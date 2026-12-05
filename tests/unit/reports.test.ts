// The report's numbers. Expected values are worked out by hand.
import { describe, expect, test } from "vitest";
import { azReports } from "@/lib/i18n/az/reports";
import {
  axisMax,
  faultCounts,
  fridgeRows,
  repeatNumbers,
  selectTickets,
  share,
  stageDurations,
  statusCounts,
  storeRows,
  summarize,
  technicianRows,
  trend,
  type ReportTicket,
} from "@/lib/reports/calculate";
import { parseReportFilters, previousRange } from "@/lib/reports/filters";
import { reportsHref, requestsHref } from "@/lib/reports/links";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// 5 December 2026 (a Saturday), noon in Baku.
const NOW = Date.parse("2026-12-05T12:00:00+04:00");
const ID = "a0000000-0000-4000-8000-000000000004";

const at = (base: string, ms: number) => new Date(Date.parse(base) + ms).toISOString();

let number = 1000;
function ticket(values: Partial<ReportTicket> = {}): ReportTicket {
  number += 1;
  return {
    number,
    status: "new",
    faultType: "other",
    createdAt: "2026-12-01T08:00:00Z",
    acceptedAt: null,
    assignedAt: null,
    completedAt: null,
    closedAt: null,
    storeId: "s1",
    storeName: "Birinci",
    equipmentId: "e1",
    equipmentCode: "AZ-000001",
    equipmentModel: null,
    technicianId: null,
    technicianName: null,
    ...values,
  };
}

/** A closed ticket; the steps are given as time after opening. */
function closedTicket(
  [accepted, assigned, completed, closed]: [number, number, number, number],
  values: Partial<ReportTicket> = {},
) {
  const opened = values.createdAt ?? "2026-12-01T08:00:00Z";
  return ticket({
    status: "closed",
    createdAt: opened,
    acceptedAt: at(opened, accepted),
    assignedAt: at(opened, assigned),
    completedAt: at(opened, completed),
    closedAt: at(opened, closed),
    technicianId: "t1",
    technicianName: "Tural",
    ...values,
  });
}

// Two closed (5 and 11 hours), one in work, one cancelled before it was accepted.
const SAMPLE = [
  closedTicket([10 * MINUTE, 30 * MINUTE, 4 * HOUR, 5 * HOUR], { faultType: "door" }),
  closedTicket([20 * MINUTE, HOUR, 9 * HOUR, 11 * HOUR], {
    faultType: "door",
    storeId: "s2",
    storeName: "İkinci",
    equipmentId: "e2",
    equipmentCode: "AZ-000002",
  }),
  ticket({
    status: "in_repair",
    faultType: "compressor",
    acceptedAt: at("2026-12-01T08:00:00Z", 30 * MINUTE),
    assignedAt: at("2026-12-01T08:00:00Z", HOUR),
    technicianId: "t2",
    technicianName: "Rəşad",
    equipmentId: "e3",
    equipmentCode: "AZ-000003",
  }),
  ticket({ status: "cancelled" }),
];

const filtersOf = (params: Parameters<typeof parseReportFilters>[0] = {}) =>
  parseReportFilters(params, NOW);

describe("parseReportFilters", () => {
  test("shows the last 30 days by default", () => {
    expect(filtersOf()).toEqual({
      period: "30d",
      from: "2026-11-06",
      to: "2026-12-05",
      storeId: "",
      technicianId: "",
      fault: "",
    });
  });

  test.each([
    ["7d", "2026-11-29"],
    ["90d", "2026-09-07"],
    ["12m", "2025-12-06"],
  ])("period %s starts on %s", (period, from) => {
    expect(filtersOf({ period })).toMatchObject({ period, from, to: "2026-12-05" });
  });

  test("all time has no bounds", () => {
    expect(filtersOf({ period: "all" })).toMatchObject({ period: "all", from: "", to: "" });
  });

  test("takes today from Baku, not from UTC", () => {
    const evening = Date.parse("2026-12-04T21:00:00Z");
    expect(parseReportFilters({ period: "7d" }, evening).to).toBe("2026-12-05");
  });

  test("typed dates win over the preset; a missing end is today", () => {
    expect(filtersOf({ period: "7d", from: "2026-11-01" })).toMatchObject({
      period: "custom",
      from: "2026-11-01",
      to: "2026-12-05",
    });
    expect(filtersOf({ to: "2026-11-01" })).toMatchObject({ from: "", to: "2026-11-01" });
  });

  test("puts reversed dates in order", () => {
    expect(filtersOf({ from: "2026-11-30", to: "2026-11-01" })).toMatchObject({
      from: "2026-11-01",
      to: "2026-11-30",
    });
  });

  test("reads the dimensions and ignores invalid values", () => {
    expect(filtersOf({ store: ID.toUpperCase(), technician: ID, fault: "door" })).toMatchObject({
      storeId: ID,
      technicianId: ID,
      fault: "door",
    });
    expect(
      filtersOf({
        period: "1y",
        from: "2026-02-30",
        store: "1",
        technician: [ID, ID],
        fault: "toString",
      }),
    ).toEqual(filtersOf());
  });

  test("the previous period has the same length and ends the day before", () => {
    expect(previousRange(filtersOf())).toEqual({ from: "2026-10-07", to: "2026-11-05" });
    expect(previousRange(filtersOf({ from: "2026-12-01", to: "2026-12-01" }))).toEqual({
      from: "2026-11-30",
      to: "2026-11-30",
    });
    expect(previousRange(filtersOf({ period: "all" }))).toBeNull();
    expect(previousRange(filtersOf({ to: "2026-11-01" }))).toBeNull();
  });
});

describe("the cohort", () => {
  test("counts whole Baku days of opening", () => {
    const before = ticket({ createdAt: "2026-11-30T19:59:59Z" });
    const first = ticket({ createdAt: "2026-11-30T20:00:00Z" });
    const last = ticket({ createdAt: "2026-12-01T19:59:59Z" });
    const after = ticket({ createdAt: "2026-12-01T20:00:00Z" });
    const filters = filtersOf({ from: "2026-12-01", to: "2026-12-01" });
    expect(selectTickets([before, first, last, after], filters)).toEqual([first, last]);
  });

  test("applies store, technician and fault", () => {
    const filters = filtersOf();
    expect(selectTickets(SAMPLE, { ...filters, storeId: "s2" })).toEqual([SAMPLE[1]]);
    expect(selectTickets(SAMPLE, { ...filters, technicianId: "t2" })).toEqual([SAMPLE[2]]);
    expect(selectTickets(SAMPLE, { ...filters, fault: "door", storeId: "s1" })).toEqual([
      SAMPLE[0],
    ]);
  });
});

describe("summary", () => {
  test("counts and averages", () => {
    expect(summarize(SAMPLE)).toEqual({
      total: 4,
      open: 1,
      closed: 2,
      cancelled: 1,
      closeMs: 8 * HOUR,
      acceptMs: 20 * MINUTE,
    });
  });

  test("has no averages without data", () => {
    expect(summarize([])).toEqual({
      total: 0,
      open: 0,
      closed: 0,
      cancelled: 0,
      closeMs: null,
      acceptMs: null,
    });
  });

  test("the stages add up to the average closing time", () => {
    const result = stageDurations(SAMPLE);
    expect(result.count).toBe(2);
    expect(result.stages.map((s) => [s.key, s.ms])).toEqual([
      ["accept", 15 * MINUTE],
      ["assign", 30 * MINUTE],
      ["work", 5 * HOUR + 45 * MINUTE],
      ["close", HOUR + 30 * MINUTE],
    ]);
    expect(result.totalMs).toBe(summarize(SAMPLE).closeMs);
  });

  test("status and fault counts add up to the total", () => {
    const statuses = statusCounts(SAMPLE);
    expect(statuses).toHaveLength(9);
    expect(statuses.filter((s) => s.count)).toEqual([
      { status: "in_repair", count: 1 },
      { status: "closed", count: 2 },
      { status: "cancelled", count: 1 },
    ]);
    const faults = faultCounts(SAMPLE);
    expect(faults.slice(0, 3)).toEqual([
      { fault: "door", count: 2 },
      { fault: "compressor", count: 1 },
      { fault: "other", count: 1 },
    ]);
    expect(faults.reduce((sum, f) => sum + f.count, 0)).toBe(4);
  });

  test("percentages", () => {
    expect(share(1, 3)).toBe(33);
    expect(share(2, 3)).toBe(67);
    expect(share(0, 0)).toBe(0);
  });
});

describe("repeated breakdowns", () => {
  const day = (n: number, values: Partial<ReportTicket> = {}) =>
    ticket({ createdAt: at("2026-01-01T08:00:00Z", n * DAY), status: "closed", ...values });

  test("a request within 30 days of the previous one is a repeat", () => {
    const first = day(0);
    const exactly30 = day(30);
    const after31 = day(61);
    expect(repeatNumbers([after31, first, exactly30])).toEqual(new Set([exactly30.number]));
  });

  test("cancelled requests and other fridges do not count", () => {
    const tickets = [day(0, { status: "cancelled" }), day(1), day(2, { equipmentId: "e2" })];
    expect(repeatNumbers(tickets)).toEqual(new Set());
  });

  test("the earlier request may be older than the cohort", () => {
    const old = day(0);
    const recent = day(10);
    const [row] = fridgeRows([recent], repeatNumbers([old, recent]));
    expect(row).toMatchObject({ total: 1, repeats: 1 });
  });

  test("fridges that break repeatedly come first", () => {
    const calm = [day(0), day(100), day(200)];
    const bad = [day(0, { equipmentId: "e2" }), day(5, { equipmentId: "e2", status: "new" })];
    const all = [...calm, ...bad];
    expect(
      fridgeRows(all, repeatNumbers(all)).map((r) => [r.id, r.total, r.repeats, r.open]),
    ).toEqual([
      ["e2", 2, 1, 1],
      ["e1", 3, 0, 0],
    ]);
  });
});

describe("tables", () => {
  test("stores", () => {
    expect(storeRows(SAMPLE).map((r) => [r.name, r.total, r.open, r.closed, r.closeMs])).toEqual([
      ["Birinci", 3, 1, 1, 5 * HOUR],
      ["İkinci", 1, 0, 1, 11 * HOUR],
    ]);
  });

  test("technicians, with the unassigned requests last", () => {
    expect(
      technicianRows(SAMPLE).map((r) => [r.id, r.total, r.closed, r.open, r.cancelled, r.workMs]),
    ).toEqual([
      // 3.5 and 8 hours from assignment to the end of work.
      ["t1", 2, 2, 0, 0, 5 * HOUR + 45 * MINUTE],
      ["t2", 1, 0, 1, 0, null],
      ["", 1, 0, 0, 1, null],
    ]);
  });
});

describe("trend", () => {
  const range = (params: Parameters<typeof filtersOf>[0], tickets: ReportTicket[] = []) =>
    trend(tickets, filtersOf(params), NOW);

  test("days for a week, split by outcome", () => {
    const { unit, buckets } = range({ period: "7d" }, SAMPLE);
    expect(unit).toBe("day");
    expect(buckets).toHaveLength(7);
    expect(buckets[2]).toEqual({
      from: "2026-12-01",
      to: "2026-12-01",
      total: 4,
      open: 1,
      closed: 2,
      cancelled: 1,
    });
    expect(buckets.reduce((sum, b) => sum + b.total, 0)).toBe(4);
  });

  test("weeks from Monday for 90 days, the ends clipped to the range", () => {
    const { unit, buckets } = range({ from: "2026-09-09", to: "2026-12-05" });
    expect(unit).toBe("week");
    expect(buckets).toHaveLength(13);
    expect(buckets[0]).toMatchObject({ from: "2026-09-09", to: "2026-09-13" });
    expect(buckets[1]).toMatchObject({ from: "2026-09-14", to: "2026-09-20" });
    expect(buckets[12]).toMatchObject({ from: "2026-11-30", to: "2026-12-05" });
  });

  test("months for a year", () => {
    const { unit, buckets } = range({ period: "12m" });
    expect(unit).toBe("month");
    expect(buckets).toHaveLength(13);
    expect(buckets[0]).toMatchObject({ from: "2025-12-06", to: "2025-12-31" });
    expect(buckets[12]).toMatchObject({ from: "2026-12-01", to: "2026-12-05" });
  });

  test("all time starts at the first request", () => {
    const { buckets } = range({ period: "all" }, SAMPLE);
    expect(buckets.map((b) => b.from)).toEqual([
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
    ]);
    expect(range({ period: "all" }).buckets).toEqual([]);
  });

  test("does not draw days that have not come", () => {
    expect(range({ from: "2026-12-04", to: "2027-12-31" }).buckets).toHaveLength(2);
  });

  test.each([
    [0, 2],
    [3, 4],
    [5, 6],
    [7, 8],
    [9, 10],
    [11, 20],
    [25, 40],
    [100, 100],
    [101, 200],
  ])("the axis for %i goes to %i", (highest, max) => {
    expect(axisMax(highest)).toBe(max);
  });
});

describe("links", () => {
  const stores = new Map([
    ["s1", "Market"],
    ["s2", "Nərimanov Market"],
    ["s3", "Sumqayıt Ərzaq"],
  ]);

  test("keeps only what differs from the default", () => {
    expect(reportsHref(filtersOf())).toBe("/reports");
    expect(reportsHref(filtersOf({ period: "90d", fault: "door" }))).toBe(
      "/reports?period=90d&fault=door",
    );
    expect(reportsHref(filtersOf({ from: "2026-11-01", to: "2026-11-30" }))).toBe(
      "/reports?from=2026-11-01&to=2026-11-30",
    );
  });

  test("opens the requests list with the same period", () => {
    const filters = filtersOf({ period: "7d" });
    expect(requestsHref(filters, stores, { status: "all" })).toBe(
      "/admin/requests?status=all&from=2026-11-29&to=2026-12-05",
    );
    // Open requests are the list's default.
    expect(requestsHref(filters, stores, { status: "open", technicianId: ID })).toBe(
      `/admin/requests?from=2026-11-29&to=2026-12-05&technician=${ID}`,
    );
  });

  test("gives no link when the list could not show the same requests", () => {
    const filters = filtersOf({ period: "all" });
    expect(requestsHref({ ...filters, fault: "door" }, stores, { status: "all" })).toBeNull();
    // "Market" would also find "Nərimanov Market".
    expect(requestsHref({ ...filters, storeId: "s1" }, stores, { status: "all" })).toBeNull();
    expect(requestsHref({ ...filters, storeId: "s3" }, stores, { status: "closed" })).toBe(
      "/admin/requests?status=closed&q=Sumqay%C4%B1t+%C6%8Frzaq",
    );
    expect(requestsHref(filters, stores, { status: "all", storeId: "s1" })).toBeNull();
    expect(requestsHref(filters, stores, { status: "all", code: null })).toBeNull();
    expect(requestsHref(filters, stores, { status: "all", code: "AZ-000002" })).toBe(
      "/admin/requests?status=all&q=AZ-000002",
    );
  });
});

test.each([
  [20_000, "1 dəq-dən az"],
  [45 * MINUTE, "45 dəq"],
  [5 * HOUR, "5 saat"],
  [5 * HOUR + 20 * MINUTE, "5 saat 20 dəq"],
  [DAY - 10_000, "1 gün"],
  [2 * DAY + 4 * HOUR + 10 * MINUTE, "2 gün 4 saat"],
])("writes the duration %i ms as %s", (ms, written) => {
  expect(azReports.duration(ms)).toBe(written);
});
