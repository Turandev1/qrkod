import { TICKET_STATUSES, type TicketStatus } from "@/lib/tickets/status";

/** The way a request normally goes, shown as steps. */
export const STEPS = [
  "new",
  "accepted",
  "assigned",
  "on_the_way",
  "in_repair",
  "awaiting_confirmation",
  "closed",
] as const satisfies readonly TicketStatus[];

/** The step a status stands on, or -1 for a cancelled request. */
export function stepOf(status: TicketStatus): number {
  // Waiting for a part is a pause of the repair, not a step of its own.
  const step = status === "waiting_parts" ? "in_repair" : status;
  return (STEPS as readonly TicketStatus[]).indexOf(step);
}

export function countByStatus(tickets: readonly { status: TicketStatus }[]) {
  const counts = Object.fromEntries(TICKET_STATUSES.map((s) => [s, 0])) as Record<
    TicketStatus,
    number
  >;
  for (const { status } of tickets) counts[status] += 1;
  return counts;
}
