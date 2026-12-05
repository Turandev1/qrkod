"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { field, type FormState } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { sendPendingSafely } from "@/lib/notifications/send";
import { performTicketAction } from "./perform";
import { isTicketAction, type TicketAction, type TicketState } from "./status";

/**
 * The form action of every ticket button, for ActionForm:
 *   ticketAction.bind(null, ticket.id, "cancel", { status, technicianId })
 * Form fields: "technician_id" for assign; "text" for work done, reason or note.
 */
export async function ticketAction(
  ticketId: string,
  action: TicketAction,
  seen: TicketState,
  _previous: FormState,
  data: FormData,
): Promise<FormState> {
  const user = await requireUser();
  if (!isTicketAction(action) || typeof seen !== "object" || !seen) {
    return { error: az.common.failed };
  }

  const result = await performTicketAction(user, ticketId, action, seen, {
    technicianId: field(data, "technician_id"),
    text: field(data, "text"),
  });

  // Not after a refusal: a re-render would replace the form together with its message,
  // which already asks to reload.
  if (result.ok) {
    revalidatePath("/admin/requests", "layout");
    revalidatePath("/tech", "layout");
    // The change may have queued a message; it is sent after the response.
    after(sendPendingSafely);
  }
  return result;
}
