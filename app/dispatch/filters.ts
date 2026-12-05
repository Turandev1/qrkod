// The list's filters. Everything here comes from the URL, so an invalid value is ignored.
import { isUuid } from "@/lib/forms";
import { REASSIGNABLE_STATUSES, TICKET_STATUSES, type TicketStatus } from "@/lib/tickets/status";
import { matches } from "../admin/customers/matches";

export interface Filters {
  query: string;
  /** "open" is the default. */
  status: TicketStatus | "open" | "all";
  technicianId: string;
  /** Creation dates in Baku, "YYYY-MM-DD", both inclusive. */
  from: string;
  to: string;
}

export type SearchParams = Partial<
  Record<"q" | "status" | "technician" | "from" | "to", string | string[]>
>;

const text = (value: string | string[] | undefined) =>
  typeof value === "string" ? value.trim() : "";

/** The value if it is a real calendar date of this century, otherwise "". */
function date(value: string): string {
  if (!/^20\d\d-\d\d-\d\d$/.test(value)) return "";
  const parsed = new Date(`${value}T00:00:00Z`);
  // "2026-02-30" parses as a date in March.
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value) ? value : "";
}

export function parseFilters(params: SearchParams): Filters {
  const status = text(params.status);
  const technician = text(params.technician);
  return {
    query: text(params.q),
    status:
      status === "all" ? "all" : (TICKET_STATUSES.find((known) => known === status) ?? "open"),
    technicianId: isUuid(technician) ? technician.toLowerCase() : "",
    from: date(text(params.from)),
    to: date(text(params.to)),
  };
}

// Baku is UTC+4 all year.
const dayStart = (day: string) => Date.parse(`${day}T00:00:00+04:00`);
const DAY = 24 * 60 * 60 * 1000;

/** The bounds of tickets.created_at: from `gte` up to, but not including, `lt`. */
export function createdRange({ from, to }: Pick<Filters, "from" | "to">) {
  return {
    gte: from ? new Date(dayStart(from)).toISOString() : null,
    lt: to ? new Date(dayStart(to) + DAY).toISOString() : null,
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
