import { azTickets } from "@/lib/i18n/az/tickets";
import type { TicketStatus } from "@/lib/tickets/status";

export function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span className="badge" data-status={status}>
      {azTickets.statuses[status]}
    </span>
  );
}
