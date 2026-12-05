// Which rows each role can and cannot read, for every table.
import { describe, expect, test } from "vitest";
import { PERMISSIONS, ROLE_KEYS } from "@/lib/rbac/permissions";
import {
  column,
  expectDenied,
  must,
  SIGNED_IN,
  STAFF_ROLE,
  TEST_PERMISSION,
  TEST_ROLE,
  type Persona,
  type SignedIn,
  type World,
} from "../fixtures";

/**
 * "all": every fixture row is visible (seeded rows and other people's rows may be there too).
 * A list: the whole table, unfiltered, shows exactly these.
 */
type Visible = "all" | string[];

interface TableReads {
  column: string;
  fixtures: (w: World) => string[];
  see: (w: World) => Record<SignedIn, Visible>;
}

const everyone = (): Record<SignedIn, Visible> => ({
  super_admin: "all",
  admin: "all",
  staff: "all",
  technician: "all",
});

const staffAnd = (technician: Visible, staff: Visible = "all"): Record<SignedIn, Visible> => ({
  super_admin: "all",
  admin: "all",
  staff,
  technician,
});

const tickets = (w: World) => Object.values(w.ticket);

export const READABLE_TABLES: Record<string, TableReads> = {
  owner_companies: {
    column: "id",
    fixtures: (w) => [w.company],
    see: () => staffAnd([]),
  },
  roles: {
    column: "key",
    fixtures: () => [...ROLE_KEYS, TEST_ROLE, STAFF_ROLE],
    see: everyone,
  },
  permissions: {
    column: "key",
    fixtures: () => [...PERMISSIONS, TEST_PERMISSION],
    see: everyone,
  },
  role_permissions: {
    column: "permission_key",
    fixtures: () => [...PERMISSIONS, TEST_PERMISSION],
    see: everyone,
  },
  user_permissions: {
    column: "user_id",
    fixtures: (w) => SIGNED_IN.map((r) => w.user[r].id),
    see: (w) => staffAnd([w.user.technician.id], [w.user.staff.id]),
  },
  profiles: {
    column: "id",
    fixtures: (w) => [...SIGNED_IN.map((r) => w.user[r].id), w.user.otherTechnician.id],
    see: (w) => staffAnd([w.user.technician.id]),
  },
  customers: {
    column: "id",
    fixtures: (w) => Object.values(w.customer),
    see: (w) => staffAnd([w.customer.a]),
  },
  equipment: {
    column: "id",
    fixtures: (w) => Object.values(w.equipment),
    see: (w) => staffAnd([w.equipment.a]),
  },
  tickets: {
    column: "id",
    fixtures: tickets,
    see: (w) => staffAnd([w.ticket.a]),
  },
  ticket_events: {
    column: "ticket_id",
    fixtures: tickets,
    see: (w) => staffAnd([w.ticket.a]),
  },
  attachments: {
    column: "ticket_id",
    fixtures: tickets,
    see: (w) => staffAnd([w.ticket.a]),
  },
};

const TABLE_NAMES = Object.keys(READABLE_TABLES);

/** The ticket-related rows a technician sees, unfiltered. */
async function technicianView(w: World, persona: Persona) {
  const db = w.user[persona].client;
  const read = async (table: string, name: string) =>
    column(await db.from(table).select(name), name);
  return {
    tickets: await read("tickets", "id"),
    ticket_events: await read("ticket_events", "ticket_id"),
    attachments: await read("attachments", "ticket_id"),
    customers: await read("customers", "id"),
    equipment: await read("equipment", "id"),
  };
}

const viewOf = (ticket: string[], customers: string[], equipment: string[]) => ({
  tickets: [...ticket].sort(),
  ticket_events: [...ticket].sort(),
  attachments: [...ticket].sort(),
  customers: [...customers].sort(),
  equipment: [...equipment].sort(),
});

export function readTests(world: () => World) {
  describe.each(SIGNED_IN)("reads as %s", (role) => {
    test.each(TABLE_NAMES)("%s", async (table) => {
      const w = world();
      const spec = READABLE_TABLES[table];
      const expected = spec.see(w)[role];
      const query = w.user[role].client.from(table).select(spec.column);
      if (expected === "all") {
        const fixtures = spec.fixtures(w);
        const result = await query.in(spec.column, fixtures);
        expect(column(result, spec.column)).toEqual([...fixtures].sort());
      } else {
        expect(column(await query, spec.column)).toEqual([...expected].sort());
      }
    });

    test.each(["outbox", "telegram_links"])("%s is not readable", async (table) => {
      expectDenied(await world().user[role].client.from(table).select("*"));
    });
  });

  describe("technicians and each other's tickets", () => {
    test("the other technician sees exactly their own ticket and what belongs to it", async () => {
      const w = world();
      expect(await technicianView(w, "otherTechnician")).toEqual(
        viewOf([w.ticket.b], [w.customer.b], [w.equipment.b]),
      );
    });

    test("asking for another technician's rows by id returns nothing", async () => {
      const w = world();
      const db = w.user.technician.client;
      const lookups = [
        db.from("tickets").select("id").eq("id", w.ticket.b),
        db.from("ticket_events").select("id").eq("ticket_id", w.ticket.b),
        db.from("attachments").select("id").eq("ticket_id", w.ticket.b),
        db.from("customers").select("id").eq("id", w.customer.b),
        db.from("equipment").select("id").eq("id", w.equipment.b),
        db.from("profiles").select("id").eq("id", w.user.otherTechnician.id),
      ];
      for (const lookup of lookups) expect(must(await lookup)).toEqual([]);
    });

    test("reassigning a ticket moves all access with it at once", async () => {
      const w = world();
      const assign = async (technician_id: string) =>
        must(await w.admin.from("tickets").update({ technician_id }).eq("id", w.ticket.a));
      try {
        await assign(w.user.otherTechnician.id);
        expect(await technicianView(w, "technician")).toEqual(viewOf([], [], []));
        expect(await technicianView(w, "otherTechnician")).toEqual(
          viewOf(
            [w.ticket.a, w.ticket.b],
            [w.customer.a, w.customer.b],
            [w.equipment.a, w.equipment.b],
          ),
        );
      } finally {
        await assign(w.user.technician.id);
      }
      expect(await technicianView(w, "technician")).toEqual(
        viewOf([w.ticket.a], [w.customer.a], [w.equipment.a]),
      );
    });
  });

  describe("an Auth user without a profile", () => {
    test.each(TABLE_NAMES)("reads nothing from %s", async (table) => {
      const { client } = world().user.orphan;
      expect(must(await client.from(table).select("*"))).toEqual([]);
    });
  });

  describe("anon reads nothing", () => {
    test.each([...TABLE_NAMES, "outbox", "telegram_links"])("%s", async (table) => {
      const w = world();
      // Positive control: there is something to read.
      expect(must(await w.admin.from(table).select("*").limit(1))).toHaveLength(1);
      const result = await w.anon.from(table).select("*");
      expectDenied(result);
      expect(result.data).toBeNull();
    });

    test.each(["my_permissions", "has_permission", "can_manage_role", "is_active_user"])(
      "anon cannot call %s",
      async (name) => {
        const w = world();
        const args = {
          has_permission: { perm: "tickets.view" },
          can_manage_role: { target_role_id: w.roleId.technician },
        }[name];
        // Positive control: the same call works for a signed-in user.
        must(await w.user.admin.client.rpc(name, args));
        expectDenied(await w.anon.rpc(name, args));
      },
    );
  });
}
