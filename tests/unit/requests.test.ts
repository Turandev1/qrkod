import { describe, expect, test } from "vitest";
import { describeEvent } from "@/app/admin/requests/[id]/history";
import {
  createdRange,
  matchesSearch,
  needsReassign,
  parseFilters,
} from "@/app/admin/requests/filters";
import { TICKET_STATUSES } from "@/lib/tickets/status";

const ID = "a0000000-0000-4000-8000-000000000004";
const DEFAULTS = { query: "", status: "open", technicianId: "", from: "", to: "" };

describe("parseFilters", () => {
  test("shows open tickets by default", () => {
    expect(parseFilters({})).toEqual(DEFAULTS);
    // What the GET form sends when nothing is chosen.
    expect(parseFilters({ q: "", status: "", technician: "", from: "", to: "" })).toEqual(DEFAULTS);
  });

  test.each(["all", ...TICKET_STATUSES])("accepts status %s", (status) => {
    expect(parseFilters({ status }).status).toBe(status);
  });

  test("reads the other filters", () => {
    const params = {
      q: " 1005 ",
      technician: ID.toUpperCase(),
      from: "2026-11-01",
      to: "2028-02-29",
    };
    expect(parseFilters(params)).toEqual({
      ...DEFAULTS,
      query: "1005",
      technicianId: ID,
      from: "2026-11-01",
      to: "2028-02-29",
    });
  });

  test("ignores invalid and repeated values", () => {
    expect(parseFilters({ status: "toString", technician: "1", from: "yesterday" })).toEqual(
      DEFAULTS,
    );
    expect(
      parseFilters({ q: ["a", "b"], status: ["new", "closed"], technician: [ID, ID] }),
    ).toEqual(DEFAULTS);
  });

  test.each(["2026-02-29", "2026-02-30", "2026-13-01", "2026-00-10", "2026-1-1", "0000-01-01"])(
    "ignores the date %s",
    (day) => {
      expect(parseFilters({ from: day, to: day })).toEqual(DEFAULTS);
    },
  );
});

describe("createdRange", () => {
  test("covers whole Baku days", () => {
    expect(createdRange({ from: "2026-12-04", to: "2026-12-04" })).toEqual({
      gte: "2026-12-03T20:00:00.000Z",
      lt: "2026-12-04T20:00:00.000Z",
    });
  });

  test("crosses a year", () => {
    expect(createdRange({ from: "2027-01-01", to: "2026-12-31" })).toEqual({
      gte: "2026-12-31T20:00:00.000Z",
      lt: "2026-12-31T20:00:00.000Z",
    });
  });

  test("leaves a missing side open", () => {
    expect(createdRange({ from: "", to: "" })).toEqual({ gte: null, lt: null });
  });
});

describe("matchesSearch", () => {
  const ticket = {
    number: 1005,
    store: "Nərimanov Market",
    code: "AZ-000002",
    phone: "+994501110001",
  };

  test.each([
    "",
    "1005",
    "nərimanov",
    "MARKET",
    "az-000002",
    "+99450111",
    "+994 50 111 00 01",
    "050 111-00-01",
    "(050) 111 00 01",
  ])("finds the ticket by %j", (query) => {
    expect(matchesSearch(query, ticket)).toBe(true);
  });

  test.each(["1006", "yasamal", "AZ-000003", "055 111 00 01", "- -", "market 050"])(
    "does not find it by %j",
    (query) => {
      expect(matchesSearch(query, ticket)).toBe(false);
    },
  );

  test("works without a visible store and fridge", () => {
    expect(matchesSearch("1005", { number: 1005, phone: ticket.phone })).toBe(true);
    expect(matchesSearch("market", { number: 1005, phone: ticket.phone })).toBe(false);
  });
});

describe("needsReassign", () => {
  const assignable = [{ id: "other" }];

  test.each(TICKET_STATUSES)("%s", (status) => {
    const expected = ["assigned", "on_the_way", "in_repair", "waiting_parts"].includes(status);
    expect(needsReassign({ status, technician_id: ID }, assignable)).toBe(expected);
  });

  test("not for an assignable technician or no technician", () => {
    expect(needsReassign({ status: "assigned", technician_id: "other" }, assignable)).toBe(false);
    expect(needsReassign({ status: "assigned", technician_id: null }, assignable)).toBe(false);
  });
});

describe("describeEvent", () => {
  test("names both statuses of a change", () => {
    const change = { old_status: "assigned", new_status: "on_the_way" } as const;
    expect(describeEvent({ event: "ticket.status_changed", ...change })).toBe(
      "Texnik təyin edildi → Yolda",
    );
  });

  test("names other events and keeps unknown ones", () => {
    const none = { old_status: null, new_status: null };
    expect(describeEvent({ event: "ticket.note", ...none })).toBe("Qeyd əlavə edildi");
    expect(describeEvent({ event: "toString", ...none })).toBe("toString");
  });
});
