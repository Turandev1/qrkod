import { ActionForm } from "@/components/action-form";
import { azRequests } from "@/lib/i18n/az/requests";
import { azTickets } from "@/lib/i18n/az/tickets";
import { ticketAction } from "@/lib/tickets/actions";
import { MAX_TEXT } from "@/lib/tickets/perform";
import { TICKET_ACTIONS, type TicketAction, type TicketState } from "@/lib/tickets/status";
import type { Technician } from "@/lib/tickets/technicians";

const textLabels = {
  work_done: azTickets.workDone,
  reason: azTickets.reason,
  note: azTickets.note,
};

/** The form of one action: its button and whatever has to be entered with it. */
export function TicketActionForm({
  ticketId,
  action,
  seen,
  technicians,
}: {
  ticketId: string;
  action: TicketAction;
  seen: TicketState;
  technicians: readonly Technician[];
}) {
  const rule = TICKET_ACTIONS[action];
  const requires = "requires" in rule ? rule.requires : undefined;
  const others = technicians.filter((t) => t.id !== seen.technicianId);

  if (requires === "technician" && others.length === 0) {
    return <p className="muted">{azRequests.noOtherTechnician}</p>;
  }

  return (
    <ActionForm
      key={`${action}:${seen.status}:${seen.technicianId}`}
      action={ticketAction.bind(null, ticketId, action, seen)}
      submitLabel={
        action === "assign" && seen.technicianId
          ? azRequests.changeTechnician
          : azTickets.actions[action]
      }
      confirm={action === "cancel" ? azRequests.cancelConfirm : undefined}
      buttonClassName={action === "cancel" ? "danger" : undefined}
      resetOnSuccess={action === "note"}
    >
      {requires === "technician" ? (
        <label>
          {azTickets.technician}
          <select name="technician_id" required defaultValue="">
            <option value="" disabled>
              {azRequests.chooseTechnician}
            </option>
            {others.map((t) => (
              <option key={t.id} value={t.id}>
                {[t.phone ? `${t.fullName} (${t.phone})` : t.fullName]
                  .concat(t.telegramConnected ? [] : [azRequests.noTelegram])
                  .join(" · ")}
              </option>
            ))}
          </select>
        </label>
      ) : (
        requires && (
          <label>
            {textLabels[requires]}
            <textarea name="text" rows={3} maxLength={MAX_TEXT} required />
          </label>
        )
      )}
    </ActionForm>
  );
}
