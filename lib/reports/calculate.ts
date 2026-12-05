// The numbers of the report. A report is a cohort: the requests OPENED in the chosen days,
// as they are now. Every breakdown counts the same cohort, so its parts add up to the total.
import { bakuDay, createdRange, DAY_MS } from "@/lib/baku-date";
import {
  FAULT_TYPES,
  OPEN_STATUSES,
  TICKET_STATUSES,
  type FaultType,
  type TicketStatus,
} from "@/lib/tickets/status";
import { addDays, dayCount, type DayRange, type ReportFilters } from "./filters";

export interface ReportTicket {
  number: number;
  status: TicketStatus;
  faultType: FaultType;
  createdAt: string;
  acceptedAt: string | null;
  assignedAt: string | null;
  completedAt: string | null;
  closedAt: string | null;
  /** The store at the time of opening. */
  storeId: string;
  storeName: string | null;
  equipmentId: string;
  equipmentCode: string | null;
  equipmentModel: string | null;
  /** The technician the request is on now. */
  technicianId: string | null;
  technicianName: string | null;
}

/** A request is a repeat when the fridge had another one this many days or less before it. */
export const REPEAT_DAYS = 30;

/** The cohort: opened within the days of the range and matching the other filters. */
export function selectTickets(
  tickets: readonly ReportTicket[],
  filters: ReportFilters,
  range: DayRange = filters,
): ReportTicket[] {
  const { gte, lt } = createdRange(range);
  const after = gte ? Date.parse(gte) : -Infinity;
  const before = lt ? Date.parse(lt) : Infinity;
  return tickets.filter((t) => {
    const opened = Date.parse(t.createdAt);
    return (
      opened >= after &&
      opened < before &&
      (!filters.storeId || t.storeId === filters.storeId) &&
      (!filters.technicianId || t.technicianId === filters.technicianId) &&
      (!filters.fault || t.faultType === filters.fault)
    );
  });
}

/** The average of the durations that exist; null when there are none. */
function average(
  tickets: readonly ReportTicket[],
  from: (t: ReportTicket) => string | null,
  to: (t: ReportTicket) => string | null,
): number | null {
  let sum = 0;
  let count = 0;
  for (const ticket of tickets) {
    const start = from(ticket);
    const end = to(ticket);
    if (!start || !end) continue;
    sum += Date.parse(end) - Date.parse(start);
    count += 1;
  }
  return count ? sum / count : null;
}

const opened = (t: ReportTicket) => t.createdAt;
// A ticket can only be "closed" in that status; the timestamp alone is not trusted.
const closed = (t: ReportTicket) => (t.status === "closed" ? t.closedAt : null);

export interface Counts {
  total: number;
  open: number;
  closed: number;
  cancelled: number;
}

function count(tickets: readonly ReportTicket[]): Counts {
  const counts = { total: tickets.length, open: 0, closed: 0, cancelled: 0 };
  for (const { status } of tickets) {
    if (OPEN_STATUSES.includes(status)) counts.open += 1;
    else if (status === "closed") counts.closed += 1;
    else counts.cancelled += 1;
  }
  return counts;
}

export interface Summary extends Counts {
  /** From opening to closing, of the closed requests. */
  closeMs: number | null;
  /** From opening to accepting, of every request that was accepted. */
  acceptMs: number | null;
}

export const summarize = (tickets: readonly ReportTicket[]): Summary => ({
  ...count(tickets),
  closeMs: average(tickets, opened, closed),
  acceptMs: average(tickets, opened, (t) => t.acceptedAt),
});

export const STAGES = ["accept", "assign", "work", "close"] as const;
export type Stage = (typeof STAGES)[number];

/**
 * The average of each stage over the closed requests that have every timestamp, so that
 * the stages add up to the total.
 */
export function stageDurations(tickets: readonly ReportTicket[]) {
  const complete = tickets.filter(
    (t) => closed(t) && t.acceptedAt && t.assignedAt && t.completedAt,
  );
  const bounds: Record<Stage, [keyof ReportTicket, keyof ReportTicket]> = {
    accept: ["createdAt", "acceptedAt"],
    assign: ["acceptedAt", "assignedAt"],
    work: ["assignedAt", "completedAt"],
    close: ["completedAt", "closedAt"],
  };
  const stages = STAGES.map((key) => {
    const [from, to] = bounds[key];
    return {
      key,
      ms: average(complete, (t) => t[from] as string, (t) => t[to] as string) ?? 0,
    };
  });
  return {
    count: complete.length,
    totalMs: stages.reduce((sum, stage) => sum + stage.ms, 0),
    stages,
  };
}

export const statusCounts = (tickets: readonly ReportTicket[]) =>
  TICKET_STATUSES.map((status) => ({
    status,
    count: tickets.filter((t) => t.status === status).length,
  }));

/** Every fault type, the most frequent first. */
export const faultCounts = (tickets: readonly ReportTicket[]) =>
  FAULT_TYPES.map((fault) => ({
    fault,
    count: tickets.filter((t) => t.faultType === fault).length,
  })).sort((a, b) => b.count - a.count);

function groupBy(tickets: readonly ReportTicket[], key: (t: ReportTicket) => string) {
  const groups = new Map<string, ReportTicket[]>();
  for (const ticket of tickets) {
    const group = groups.get(key(ticket));
    if (group) group.push(ticket);
    else groups.set(key(ticket), [ticket]);
  }
  return [...groups];
}

const byName = (a: string | null, b: string | null) => (a ?? "").localeCompare(b ?? "", "az");

export function storeRows(tickets: readonly ReportTicket[]) {
  return groupBy(tickets, (t) => t.storeId)
    .map(([id, group]) => ({ id, name: group[0].storeName, ...summarize(group) }))
    .sort((a, b) => b.total - a.total || byName(a.name, b.name));
}

/**
 * The numbers of the requests that are repeats. Give it every ticket, not only the cohort:
 * the earlier request may be older than the period. Cancelled requests do not count.
 */
export function repeatNumbers(tickets: readonly ReportTicket[]): Set<number> {
  const repeats = new Set<number>();
  const real = tickets.filter((t) => t.status !== "cancelled");
  for (const [, group] of groupBy(real, (t) => t.equipmentId)) {
    group.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.number - b.number);
    for (let i = 1; i < group.length; i++) {
      const gap = Date.parse(group[i].createdAt) - Date.parse(group[i - 1].createdAt);
      if (gap <= REPEAT_DAYS * DAY_MS) repeats.add(group[i].number);
    }
  }
  return repeats;
}

/** The fridges of the cohort, those that break repeatedly first. */
export function fridgeRows(tickets: readonly ReportTicket[], repeats: ReadonlySet<number>) {
  return groupBy(tickets, (t) => t.equipmentId)
    .map(([id, group]) => {
      const latest = group.reduce((a, b) =>
        Date.parse(b.createdAt) > Date.parse(a.createdAt) ? b : a,
      );
      return {
        id,
        code: latest.equipmentCode,
        model: latest.equipmentModel,
        storeName: latest.storeName,
        total: group.length,
        open: count(group).open,
        repeats: group.filter((t) => repeats.has(t.number)).length,
        lastOpenedAt: latest.createdAt,
      };
    })
    .sort((a, b) => b.repeats - a.repeats || b.total - a.total || byName(a.code, b.code));
}

/** One row per technician; requests nobody is on form the last row, with an empty id. */
export function technicianRows(tickets: readonly ReportTicket[]) {
  return groupBy(tickets, (t) => t.technicianId ?? "")
    .map(([id, group]) => ({
      id,
      name: group[0].technicianName,
      ...summarize(group),
      workMs: average(group, (t) => t.assignedAt, (t) => t.completedAt),
    }))
    .sort(
      (a, b) =>
        Number(!a.id) - Number(!b.id) || b.total - a.total || byName(a.name, b.name),
    );
}

export type BucketUnit = "day" | "week" | "month";

export interface Bucket extends DayRange, Counts {}

/** The day after the end of the bucket that the day is in. Weeks begin on Monday. */
function nextBucket(day: string, unit: BucketUnit): string {
  if (unit === "day") return addDays(day, 1);
  const date = new Date(`${day}T00:00:00Z`);
  if (unit === "week") return addDays(day, 7 - ((date.getUTCDay() + 6) % 7));
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1))
    .toISOString()
    .slice(0, 10);
}

/**
 * The cohort over time: days up to a month, weeks up to half a year, months beyond that.
 * Without a beginning the trend starts at the first request.
 */
export function trend(tickets: readonly ReportTicket[], range: DayRange, now: number = Date.now()) {
  const days = tickets.map((t) => bakuDay(t.createdAt)).sort();
  const today = bakuDay(now);
  const from = range.from || days[0];
  if (!from) return { unit: "day" as BucketUnit, buckets: [] as Bucket[] };
  // Days that have not come yet are not drawn.
  const cap = from > today ? from : today;
  const to = range.to && range.to < cap ? range.to : cap;

  const length = dayCount(from, to);
  const unit: BucketUnit = length <= 31 ? "day" : length <= 180 ? "week" : "month";
  const buckets: Bucket[] = [];
  for (let start = from; start <= to; start = nextBucket(start, unit)) {
    const last = addDays(nextBucket(start, unit), -1);
    const end = last < to ? last : to;
    const inside = tickets.filter((t) => {
      const day = bakuDay(t.createdAt);
      return day >= start && day <= end;
    });
    buckets.push({ from: start, to: end, ...count(inside) });
  }
  return { unit, buckets };
}

/** The top of a count axis: a round even number, so that the middle tick is whole. */
export function axisMax(highest: number): number {
  if (highest <= 2) return 2;
  const magnitude = 10 ** Math.floor(Math.log10(highest));
  const step = [1, 2, 4, 6, 8, 10].find(
    (f) => f * magnitude >= highest && (f * magnitude) % 2 === 0,
  );
  return (step ?? 10) * magnitude;
}

/** A whole percentage; 0 of nothing is 0. */
export const share = (part: number, whole: number) =>
  whole ? Math.round((part / whole) * 100) : 0;
