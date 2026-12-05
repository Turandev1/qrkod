// The status rules of docs/MVP.md section 4, written out independently of lib/tickets.
import { describe, expect, test } from "vitest";
import { ROLE_PERMISSIONS, type RoleKey } from "@/lib/rbac/permissions";
import {
  availableActions,
  canPerform,
  eventOf,
  isTicketAction,
  TICKET_ACTIONS,
  TICKET_STATUSES,
  type TicketAction,
  type TicketStatus,
} from "@/lib/tickets/status";

const actor = (role: RoleKey, id = "me") => ({ id, permissions: new Set(ROLE_PERMISSIONS[role]) });
const dispatcher = actor("dispatcher");
const technician = actor("technician");

const DISPATCHER: Record<TicketStatus, TicketAction[]> = {
  new: ["accept", "cancel", "note"],
  accepted: ["assign", "cancel", "note"],
  assigned: ["assign", "cancel", "note"],
  on_the_way: ["assign", "cancel", "note"],
  in_repair: ["assign", "cancel", "note"],
  waiting_parts: ["assign", "cancel", "note"],
  awaiting_confirmation: ["close", "cancel", "note"],
  closed: ["note"],
  cancelled: ["note"],
};

const OWN_TECHNICIAN: Record<TicketStatus, TicketAction[]> = {
  new: [],
  accepted: [],
  assigned: ["depart"],
  on_the_way: ["start_repair"],
  in_repair: ["wait_parts", "finish"],
  waiting_parts: ["resume"],
  awaiting_confirmation: [],
  closed: [],
  cancelled: [],
};

describe.each(TICKET_STATUSES)("a ticket that is %s", (status) => {
  const ticket = { status, technicianId: "me" };

  test("offers the dispatcher exactly these actions", () => {
    expect(availableActions(ticket, dispatcher)).toEqual(DISPATCHER[status]);
  });

  test("offers its technician exactly these actions", () => {
    expect(availableActions(ticket, technician)).toEqual(OWN_TECHNICIAN[status]);
  });

  test("offers another technician nothing", () => {
    expect(availableActions(ticket, actor("technician", "other"))).toEqual([]);
  });
});

test("each action leads to its status", () => {
  expect(Object.fromEntries(Object.entries(TICKET_ACTIONS).map(([a, r]) => [a, r.to]))).toEqual({
    accept: "accepted",
    assign: "assigned",
    depart: "on_the_way",
    start_repair: "in_repair",
    wait_parts: "waiting_parts",
    resume: "in_repair",
    finish: "awaiting_confirmation",
    close: "closed",
    cancel: "cancelled",
    note: null,
  });
});

test("finishing needs the work done, cancelling a reason", () => {
  expect(TICKET_ACTIONS.finish.requires).toBe("work_done");
  expect(TICKET_ACTIONS.cancel.requires).toBe("reason");
});

test("the permission decides, not the role", () => {
  const only = { id: "me", permissions: new Set(["tickets.close"] as const) };
  const ticket = { status: "awaiting_confirmation" as const, technicianId: "other" };
  expect(availableActions(ticket, only)).toEqual(["close"]);
  expect(canPerform("cancel", ticket, only)).toBe(false);
});

test("history events use the unified names", () => {
  expect(eventOf("assign")).toBe("ticket.assigned");
  expect(eventOf("close")).toBe("ticket.closed");
  expect(eventOf("cancel")).toBe("ticket.status_changed");
  expect(eventOf("note")).toBe("ticket.note");
});

test("unknown action names are refused", () => {
  expect(isTicketAction("toString")).toBe(false);
  expect(isTicketAction("delete")).toBe(false);
  expect(isTicketAction(["close"])).toBe(false);
  expect(isTicketAction("close")).toBe(true);
});
