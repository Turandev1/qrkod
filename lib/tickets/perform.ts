import "server-only";
import type { CurrentUser } from "@/lib/auth/types";
import { isUuid, type FormState } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azTickets } from "@/lib/i18n/az-tickets";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  canPerform,
  eventOf,
  mayAct,
  TICKET_ACTIONS,
  type TicketAction,
  type TicketState,
} from "./status";

export const MAX_TEXT = 2000;

export interface ActionData {
  /** For "assign". */
  technicianId?: string;
  /** Work done, cancel reason or note. */
  text?: string;
}

const text = azTickets.errors;

function failed(cause: unknown): FormState {
  console.error("Ticket action failed:", cause);
  return { error: az.common.failed };
}

/**
 * Checks and applies one action on a ticket. `seen` is the ticket as the person saw it:
 * if it has changed since, nothing happens.
 */
export async function performTicketAction(
  actor: CurrentUser,
  ticketId: string,
  action: TicketAction,
  seen: TicketState,
  data: ActionData = {},
): Promise<FormState> {
  if (!isUuid(ticketId)) return { error: az.common.failed };

  const db = createAdminClient();
  const { data: row, error } = await db
    .from("tickets")
    .select("status, technician_id")
    .eq("id", ticketId)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) return failed(error);

  const ticket = row && { status: row.status, technicianId: row.technician_id };
  // One answer for a missing ticket and someone else's.
  if (!ticket || !mayAct(action, ticket, actor)) return { error: az.common.denied };
  if (ticket.status !== seen.status || ticket.technicianId !== seen.technicianId) {
    return { error: text.stale };
  }
  if (!canPerform(action, ticket, actor)) return { error: text.notAllowedNow };

  const rule = TICKET_ACTIONS[action];
  const requires = "requires" in rule ? rule.requires : undefined;
  const entered = data.text?.trim() || undefined;
  const technicianId = requires === "technician" ? data.technicianId : undefined;

  if (entered && entered.length > MAX_TEXT) return { error: text.tooLong };
  if (requires === "technician") {
    if (!technicianId || !isUuid(technicianId)) return { error: text.technicianRequired };
    if (technicianId === ticket.technicianId) return { error: text.sameTechnician };
  } else if (requires && !entered) {
    return { error: text.required[requires] };
  }

  const changed = await db.rpc("change_ticket", {
    p_ticket_id: ticketId,
    p_actor_id: actor.id,
    p_event: eventOf(action),
    p_expected_status: ticket.status,
    p_expected_technician: ticket.technicianId ?? undefined,
    p_new_status: rule.to ?? undefined,
    p_technician_id: technicianId,
    p_work_done: requires === "work_done" ? entered : undefined,
    p_note: entered,
  });
  if (changed.error) {
    // check_violation: change_ticket refused the technician.
    if (changed.error.code === "23514") return { error: text.technicianUnavailable };
    return failed(changed.error);
  }
  if (!changed.data) return { error: text.stale };
  return { ok: az.common.saved };
}
