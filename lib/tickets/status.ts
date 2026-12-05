// The status rules of a ticket (docs/MVP.md section 4). This is the only place they are
// written: pages ask it what to show, the server asks it what to allow.
import type { Permission } from "@/lib/rbac/permissions";
import type { Database } from "@/lib/supabase/database.types";

export type TicketStatus = Database["public"]["Enums"]["ticket_status"];
export type FaultType = Database["public"]["Enums"]["fault_type"];

export const TICKET_STATUSES = [
  "new",
  "accepted",
  "assigned",
  "on_the_way",
  "in_repair",
  "waiting_parts",
  "awaiting_confirmation",
  "closed",
  "cancelled",
] as const satisfies readonly TicketStatus[];

export const FAULT_TYPES = [
  "not_cooling",
  "compressor",
  "lighting",
  "door",
  "leaking",
  "other",
] as const satisfies readonly FaultType[];

export const OPEN_STATUSES: readonly TicketStatus[] = TICKET_STATUSES.filter(
  (s) => s !== "closed" && s !== "cancelled",
);

/** The technician has work to do; another one can still be put on the ticket. */
export const REASSIGNABLE_STATUSES: readonly TicketStatus[] = [
  "assigned",
  "on_the_way",
  "in_repair",
  "waiting_parts",
];

/** What the person has to enter with the action. A note is optional everywhere else. */
export type ActionInput = "technician" | "work_done" | "reason" | "note";

interface ActionRule {
  from: readonly TicketStatus[];
  /** Null: the status stays. */
  to: TicketStatus | null;
  permission: Permission;
  /** Only the technician the ticket is assigned to. */
  ownOnly?: boolean;
  requires?: ActionInput;
}

export const TICKET_ACTIONS = {
  accept: { from: ["new"], to: "accepted", permission: "tickets.accept" },
  // Also changes the technician; the ticket then starts again from "assigned".
  assign: {
    from: ["accepted", ...REASSIGNABLE_STATUSES],
    to: "assigned",
    permission: "tickets.assign",
    requires: "technician",
  },
  depart: { from: ["assigned"], to: "on_the_way", permission: "tickets.work", ownOnly: true },
  start_repair: {
    from: ["on_the_way"],
    to: "in_repair",
    permission: "tickets.work",
    ownOnly: true,
  },
  wait_parts: {
    from: ["in_repair"],
    to: "waiting_parts",
    permission: "tickets.work",
    ownOnly: true,
  },
  resume: { from: ["waiting_parts"], to: "in_repair", permission: "tickets.work", ownOnly: true },
  finish: {
    from: ["in_repair"],
    to: "awaiting_confirmation",
    permission: "tickets.work",
    ownOnly: true,
    requires: "work_done",
  },
  close: { from: ["awaiting_confirmation"], to: "closed", permission: "tickets.close" },
  cancel: { from: OPEN_STATUSES, to: "cancelled", permission: "tickets.cancel", requires: "reason" },
  note: { from: TICKET_STATUSES, to: null, permission: "tickets.note", requires: "note" },
} as const satisfies Record<string, ActionRule>;

export type TicketAction = keyof typeof TICKET_ACTIONS;

// A server action can receive anything: hasOwn alone would accept ["close"].
export const isTicketAction = (value: unknown): value is TicketAction =>
  typeof value === "string" && Object.hasOwn(TICKET_ACTIONS, value);

export interface TicketState {
  status: TicketStatus;
  technicianId: string | null;
}

interface Actor {
  id: string;
  permissions: ReadonlySet<Permission>;
}

/** Whether the person may ever do this to this ticket, whatever its status. */
export function mayAct(action: TicketAction, ticket: TicketState, actor: Actor): boolean {
  const rule: ActionRule = TICKET_ACTIONS[action];
  return actor.permissions.has(rule.permission) && (!rule.ownOnly || ticket.technicianId === actor.id);
}

export function canPerform(action: TicketAction, ticket: TicketState, actor: Actor): boolean {
  const rule: ActionRule = TICKET_ACTIONS[action];
  return mayAct(action, ticket, actor) && rule.from.includes(ticket.status);
}

/** The actions to offer on a ticket, in the order of TICKET_ACTIONS. */
export function availableActions(ticket: TicketState, actor: Actor): TicketAction[] {
  return (Object.keys(TICKET_ACTIONS) as TicketAction[]).filter((action) =>
    canPerform(action, ticket, actor),
  );
}

/** The steps of the assigned technician; other actions the user may have belong to the admin. */
export const technicianActions = (ticket: TicketState, actor: Actor): TicketAction[] =>
  availableActions(ticket, actor).filter((action) => "ownOnly" in TICKET_ACTIONS[action]);

/** The history event of an action. The names are the unified ones of MVP section 7. */
export function eventOf(action: TicketAction): string {
  if (action === "assign") return "ticket.assigned";
  if (action === "close") return "ticket.closed";
  if (action === "note") return "ticket.note";
  return "ticket.status_changed";
}
