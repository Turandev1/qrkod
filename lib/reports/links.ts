// Links of the report: to itself with other filters, and into the requests list.
import { matches } from "@/lib/search";
import type { TicketStatus } from "@/lib/tickets/status";
import { DEFAULT_PRESET, type DayRange, type ReportFilters } from "./filters";

function href(path: string, params: Record<string, string>): string {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString();
  return query ? `${path}?${query}` : path;
}

export function reportsHref(filters: ReportFilters): string {
  const custom = filters.period === "custom";
  return href("/reports", {
    period: custom || filters.period === DEFAULT_PRESET ? "" : filters.period,
    from: custom ? filters.from : "",
    to: custom ? filters.to : "",
    store: filters.storeId,
    technician: filters.technicianId,
    fault: filters.fault,
  });
}

export interface Drill {
  status: TicketStatus | "open" | "all";
  range?: DayRange;
  technicianId?: string;
  storeId?: string;
  /** One fridge; null when its code is not visible to the user. */
  code?: string | null;
}

/**
 * The requests list showing the rows behind a number, or null when the list cannot show
 * exactly them: it has no fault filter, and finds a store or a fridge only by searching
 * for its name or code.
 */
export function requestsHref(
  filters: ReportFilters,
  storeNames: ReadonlyMap<string, string | null>,
  {
    status,
    range = filters,
    technicianId = filters.technicianId,
    storeId = filters.storeId,
    code,
  }: Drill,
): string | null {
  if (filters.fault || code === null) return null;
  let search = code ?? "";
  if (code === undefined && storeId) {
    const name = storeNames.get(storeId);
    // The search also finds stores whose name merely contains this one.
    if (!name || [...storeNames.values()].filter((other) => matches(name, other)).length > 1) {
      return null;
    }
    search = name;
  }
  return href("/admin/requests", {
    // The list shows open requests when no status is given.
    status: status === "open" ? "" : status,
    from: range.from,
    to: range.to,
    technician: technicianId,
    q: search,
  });
}
