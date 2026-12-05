// Calendar days of the company's time zone. Baku is UTC+4 all year.

export const DAY_MS = 24 * 60 * 60 * 1000;

/** The value if it is a real calendar date of this century ("YYYY-MM-DD"), otherwise "". */
export function parseDay(value: string): string {
  if (!/^20\d\d-\d\d-\d\d$/.test(value)) return "";
  const parsed = new Date(`${value}T00:00:00Z`);
  // "2026-02-30" parses as a date in March.
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value) ? value : "";
}

/** The moment the day begins in Baku, in milliseconds. */
export const dayStart = (day: string) => Date.parse(`${day}T00:00:00+04:00`);

/** The Baku day a moment falls on. */
export const bakuDay = (moment: number | string) =>
  new Date(new Date(moment).getTime() + 4 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** The bounds of a timestamp column: from `gte` up to, but not including, `lt`. */
export function createdRange({ from, to }: { from: string; to: string }) {
  return {
    gte: from ? new Date(dayStart(from)).toISOString() : null,
    lt: to ? new Date(dayStart(to) + DAY_MS).toISOString() : null,
  };
}
