import { azRequests } from "@/lib/i18n/az/requests";
import { azTickets } from "@/lib/i18n/az/tickets";
import type { TicketStatus } from "@/lib/tickets/status";

/** What happened, in words. An event from elsewhere keeps its name. */
export function describeEvent({
  event,
  old_status,
  new_status,
}: {
  event: string;
  old_status: TicketStatus | null;
  new_status: TicketStatus | null;
}): string {
  if (event === "ticket.status_changed" && old_status && new_status) {
    return `${azTickets.statuses[old_status]} → ${azTickets.statuses[new_status]}`;
  }
  const names: Record<string, string> = azRequests.events;
  return Object.hasOwn(names, event) ? names[event] : event;
}
