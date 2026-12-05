// The list's filters. Everything here comes from the URL, so an invalid value is ignored.
import { parseDay } from "@/lib/baku-date";
import { isUuid } from "@/lib/forms";
import { matches } from "@/lib/search";
import { REASSIGNABLE_STATUSES, TICKET_STATUSES, type TicketStatus } from "@/lib/tickets/status";

export interface Filters {
  query: string;
  /** "open" is the default. */
  status: TicketStatus | "open" | "all";
  technicianId: string;
  /** Creation dates in Baku, "YYYY-MM-DD", both inclusive. */
  from: string;
  to: string;
}

export { createdRange } from "@/lib/baku-date";

export type SearchParams = Partial<
  Record<"q" | "status" | "technician" | "from" | "to", string | string[]>
>;

const text = (value: string | string[] | undefined) =>
  typeof value === "string" ? value.trim() : "";

export function parseFilters(params: SearchParams): Filters {
  const status = text(params.status);
  const technician = text(params.technician);
  return {
    query: text(params.q),
    status:
      status === "all" ? "all" : (TICKET_STATUSES.find((known) => known === status) ?? "open"),
    technicianId: isUuid(technician) ? technician.toLowerCase() : "",
    from: parseDay(text(params.from)),
    to: parseDay(text(params.to)),
  };
}

/** Search by ticket number, store name, equipment code or contact phone. */
export function matchesSearch(
  query: string,
  ticket: { number: number; store?: string; code?: string; phone: string },
): boolean {
  if (matches(query, String(ticket.number), ticket.store, ticket.code, ticket.phone)) return true;
  // A phone typed with spaces or the local way ("050 111-00-01"); stored as +994501110001.
  if (!/^[+\d\s()-]+$/.test(query)) return false;
  const digits = query.replace(/\D/g, "").replace(/^0/, "");
  return digits.length >= 3 && ticket.phone.replace(/\D/g, "").includes(digits);
}

/** The technician has work to do on the ticket but can no longer be given one. */
export function needsReassign(
  ticket: { status: TicketStatus; technician_id: string | null },
  assignable: readonly { id: string }[],
): boolean {
  return (
    ticket.technician_id !== null &&
    REASSIGNABLE_STATUSES.includes(ticket.status) &&
    !assignable.some((t) => t.id === ticket.technician_id)
  );
}
