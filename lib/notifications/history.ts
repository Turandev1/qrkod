import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { NotificationEvent } from "./adapter";

export interface TicketNotification {
  id: string;
  event: NotificationEvent;
  status: "pending" | "sent" | "failed" | "skipped";
  /** The technician has not connected Telegram. */
  notConnected: boolean;
  createdAt: string;
}

/** The messages of one ticket. The outbox is server only: check tickets.view first. */
export async function ticketNotifications(ticketId: string): Promise<TicketNotification[]> {
  const { data, error } = await createAdminClient()
    .from("outbox")
    .select("id, event, status, last_error, created_at")
    .eq("payload->>ticket_id", ticketId)
    .order("created_at");
  if (error) throw new Error("Could not read the notifications", { cause: error });
  return data.map((row) => ({
    id: row.id,
    event: row.event as NotificationEvent,
    status: row.status as TicketNotification["status"],
    notConnected: row.status === "failed" && row.last_error === "not_connected",
    createdAt: row.created_at,
  }));
}
