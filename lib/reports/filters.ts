// The report's filters. Everything here comes from the URL, so an invalid value is ignored.
import { bakuDay, DAY_MS, parseDay } from "@/lib/baku-date";
import { isUuid } from "@/lib/forms";
import { FAULT_TYPES, type FaultType } from "@/lib/tickets/status";

export const PRESETS = ["7d", "30d", "90d", "12m", "all"] as const;
export type Preset = (typeof PRESETS)[number];
export const DEFAULT_PRESET: Preset = "30d";

/** Calendar days of the company's time zone, both inclusive; "" leaves the side open. */
export interface DayRange {
  from: string;
  to: string;
}

export interface ReportFilters extends DayRange {
  period: Preset | "custom";
  storeId: string;
  technicianId: string;
  fault: FaultType | "";
}

export type ReportParams = Partial<
  Record<"period" | "from" | "to" | "store" | "technician" | "fault", string | string[]>
>;

export const addDays = (day: string, count: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY_MS).toISOString().slice(0, 10);

/** How many calendar days the range covers, counting both ends. */
export const dayCount = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;

function presetRange(preset: Preset, today: string): DayRange {
  if (preset === "all") return { from: "", to: "" };
  if (preset === "12m") {
    const [year, month, day] = today.split("-").map(Number);
    // The day after the same date a year ago.
    const from = new Date(Date.UTC(year - 1, month - 1, day + 1)).toISOString().slice(0, 10);
    return { from, to: today };
  }
  return { from: addDays(today, 1 - Number.parseInt(preset, 10)), to: today };
}

const text = (value: string | string[] | undefined) =>
  typeof value === "string" ? value.trim() : "";

const id = (value: string | string[] | undefined) =>
  isUuid(text(value)) ? text(value).toLowerCase() : "";

export function parseReportFilters(params: ReportParams, now: number = Date.now()): ReportFilters {
  const today = bakuDay(now);
  const fault = text(params.fault);
  const dimensions = {
    storeId: id(params.store),
    technicianId: id(params.technician),
    fault: FAULT_TYPES.find((known) => known === fault) ?? ("" as const),
  };

  // Typed dates win over the preset.
  let from = parseDay(text(params.from));
  let to = parseDay(text(params.to));
  if (from || to) {
    if (from && !to) to = from > today ? from : today;
    if (from && to < from) [from, to] = [to, from];
    return { period: "custom", from, to, ...dimensions };
  }

  const period = PRESETS.find((known) => known === text(params.period)) ?? DEFAULT_PRESET;
  return { period, ...presetRange(period, today), ...dimensions };
}

/** The same number of days right before the range; null when the range has no beginning. */
export function previousRange({ from, to }: DayRange): DayRange | null {
  if (!from || !to) return null;
  return { from: addDays(from, -dayCount(from, to)), to: addDays(from, -1) };
}
