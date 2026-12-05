// The sender: takes due rows of the outbox and hands them to the channel.
import "server-only";
import { appUrl, telegramAdminChatId, telegramBotToken } from "@/lib/env";
import { parseQrBase } from "@/lib/qr/url";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import type { ChannelAdapter, OutboxPayload, SendResult } from "./adapter";
import { ticketMessage } from "./message";
import { telegramAdapter } from "./telegram";

// Ten sends of at most 10 s each fit into the 2 minute lease of claim_outbox.
const BATCH = 10;
const MAX_ATTEMPTS = 5;
/** How long a message waits for the admin group to be configured. */
const NO_GROUP_SECONDS = 15 * 60;
/** The wait after the 1st, 2nd, 3rd and 4th failed attempt. */
const BACKOFF_SECONDS = [60, 5 * 60, 15 * 60, 60 * 60];

type Db = ReturnType<typeof createAdminClient>;
type Row = Database["public"]["Tables"]["outbox"]["Row"];
/** wait: not sendable yet through no fault of the message; the attempt does not count. */
type Outcome = SendResult | { skip: string } | { wait: string };

async function deliver(db: Db, adapter: ChannelAdapter, row: Row): Promise<Outcome> {
  const { event } = row;
  if (event !== "ticket.created" && event !== "ticket.assigned") return { skip: "unknown_event" };
  const { ticket_id: ticketId, technician_id: technicianId } =
    row.payload as unknown as OutboxPayload;

  const { data: ticket, error } = await db
    .from("tickets")
    .select(
      "number, status, technician_id, fault_type, description, contact_phone, customers(name, address), equipment(code, model)",
    )
    .eq("id", ticketId)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error("Could not read the ticket", { cause: error });
  // Each message asks for a step. Once the ticket has moved past it, it would only mislead.
  const due = event === "ticket.created" ? "new" : "assigned";
  if (ticket?.status !== due) return { skip: "handled" };

  let chatId: string;
  let path: string;
  if (event === "ticket.created") {
    const group = telegramAdminChatId();
    if (!group) return { wait: "no_admin_chat" };
    chatId = group;
    path = `/admin/requests/${ticketId}`;
  } else {
    if (!technicianId || ticket.technician_id !== technicianId) return { skip: "reassigned" };
    // A -> B -> A before A could be told: only the latest assignment is sent.
    const newer = await db
      .from("outbox")
      .select("id")
      .eq("event", event)
      .eq("payload->>ticket_id", ticketId)
      .gt("created_at", row.created_at)
      .limit(1);
    if (newer.error) throw new Error("Could not read the outbox", { cause: newer.error });
    if (newer.data.length) return { skip: "superseded" };
    const assignable = await db.rpc("assignable_technicians");
    if (assignable.error) {
      throw new Error("Could not read the technicians", { cause: assignable.error });
    }
    if (!assignable.data.some((t) => t.id === technicianId)) {
      return { skip: "technician_unavailable" };
    }
    const profile = await db
      .from("profiles")
      .select("telegram_chat_id")
      .eq("id", technicianId)
      .maybeSingle();
    if (profile.error) throw new Error("Could not read the profile", { cause: profile.error });
    // The request page explains exactly this error (lib/notifications/history.ts).
    if (!profile.data?.telegram_chat_id) {
      return { ok: false, error: "not_connected", retry: false };
    }
    chatId = profile.data.telegram_chat_id;
    path = `/tech/${ticketId}`;
  }

  const base = parseQrBase(appUrl())?.base;
  const text = ticketMessage(event, ticket, base && `${base}${path}`);
  return adapter.send({ event, ticketId, text }, { chatId });
}

/** What to write on the row. `attempts` already counts this one. */
function changes(attempts: number, outcome: Outcome) {
  if ("skip" in outcome) return { status: "skipped", last_error: outcome.skip };
  if ("wait" in outcome) {
    return {
      status: "pending",
      last_error: outcome.wait,
      attempts: attempts - 1,
      next_attempt_at: new Date(Date.now() + NO_GROUP_SECONDS * 1000).toISOString(),
    };
  }
  if (outcome.ok) return { status: "sent", last_error: null };
  if (!outcome.retry || attempts >= MAX_ATTEMPTS) {
    return { status: "failed", last_error: outcome.error };
  }
  const wait = Math.max(BACKOFF_SECONDS[attempts - 1], outcome.retryAfterSeconds ?? 0);
  return {
    status: "pending",
    last_error: outcome.error,
    next_attempt_at: new Date(Date.now() + wait * 1000).toISOString(),
  };
}

/** Sends what is due. Without a bot token the messages stay in the outbox. */
export async function sendPendingNotifications(): Promise<void> {
  const token = telegramBotToken();
  if (!token) return;
  const db = createAdminClient();
  const { data: rows, error } = await db.rpc("claim_outbox", { p_limit: BATCH });
  if (error) throw new Error("Could not claim the outbox", { cause: error });

  const adapter = telegramAdapter(token);
  // One at a time: Telegram limits how fast a bot may send.
  for (const row of rows) {
    try {
      let outcome: Outcome;
      try {
        outcome = await deliver(db, adapter, row);
      } catch (error) {
        console.error("Could not send the notification:", row.id, error);
        outcome = { ok: false, error: "internal", retry: true };
      }
      const written = await db
        .from("outbox")
        .update(changes(row.attempts, outcome))
        .eq("id", row.id)
        .select("id");
      if (written.error || !written.data.length) {
        console.error("Could not record the notification:", row.id, written.error);
      }
    } catch (error) {
      console.error("Could not record the notification:", row.id, error);
    }
  }
}

/** For after() and the webhook: sending must never fail the request that caused it. */
export async function sendPendingSafely(): Promise<void> {
  try {
    await sendPendingNotifications();
  } catch (error) {
    console.error("Could not send the notifications:", error);
  }
}
