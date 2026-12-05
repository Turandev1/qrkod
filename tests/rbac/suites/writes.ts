// Writes that must be rejected, each next to a positive control.
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { Permission } from "@/lib/rbac/permissions";
import {
  EMAIL_DOMAIN,
  expectDenied,
  MARK,
  must,
  PERMISSIONS_OF,
  SIGNED_IN,
  TEST_PERMISSION,
  withOverrides,
  type World,
} from "../fixtures";

type Row = Record<string, unknown>;

interface ServerOnlyTable {
  /** A valid new row, and the columns that identify it. */
  row: (w: World) => Row;
  key: string[];
  patch: Row;
  /** An existing fixture row to attack with update and delete. */
  target: (w: World) => Record<string, string>;
}

/** Tables that no signed-in user may write, super admin included. */
const SERVER_ONLY: Record<string, ServerOnlyTable> = {
  owner_companies: {
    row: () => ({ name: `${MARK}: forged` }),
    key: ["name"],
    patch: { name: `${MARK}: tampered` },
    target: (w) => ({ id: w.company }),
  },
  roles: {
    row: () => ({ key: "rbac_suite_forged", name: `${MARK}: forged` }),
    key: ["key"],
    patch: { is_protected: true },
    target: (w) => ({ id: w.roleId.test }),
  },
  permissions: {
    row: () => ({ key: "rbac_suite.forged" }),
    key: ["key"],
    patch: { key: "rbac_suite.tampered" },
    target: () => ({ key: TEST_PERMISSION }),
  },
  role_permissions: {
    row: (w) => ({ role_id: w.roleId.test, permission_key: "reports.view" }),
    key: ["role_id", "permission_key"],
    patch: { permission_key: "users.view" },
    target: (w) => ({ role_id: w.roleId.test, permission_key: TEST_PERMISSION }),
  },
  user_permissions: {
    row: (w) => ({
      user_id: w.user.otherTechnician.id,
      permission_key: "reports.view",
      granted: true,
    }),
    key: ["user_id", "permission_key"],
    patch: { granted: true },
    target: (w) => ({ user_id: w.user.technician.id, permission_key: "reports.view" }),
  },
  profiles: {
    row: (w) => ({ id: w.user.orphan.id, full_name: `${MARK}: forged`, role_id: w.roleId.admin }),
    key: ["id"],
    patch: { full_name: `${MARK}: tampered` },
    target: (w) => ({ id: w.user.otherTechnician.id }),
  },
  tickets: {
    row: (w) => ({
      equipment_id: w.equipment.free,
      customer_id: w.customer.c,
      fault_type: "door",
      contact_phone: "+994500000000",
      external_ref: `${MARK}: forged`,
    }),
    key: ["external_ref"],
    patch: { status: "closed" },
    target: (w) => ({ id: w.ticket.a }),
  },
  ticket_events: {
    row: (w) => ({ ticket_id: w.ticket.a, event: `${MARK}.forged` }),
    key: ["event"],
    patch: { note: "tampered" },
    target: (w) => ({ ticket_id: w.ticket.a }),
  },
  attachments: {
    row: (w) => ({ ticket_id: w.ticket.a, path: `${MARK}/forged.jpg`, kind: "photo" }),
    key: ["path"],
    patch: { kind: "video" },
    target: (w) => ({ ticket_id: w.ticket.a }),
  },
  outbox: {
    row: () => ({ event: `${MARK}.forged`, channel: "telegram", payload: {} }),
    key: ["event"],
    patch: { status: "sent" },
    target: () => ({ event: `${MARK}.fixture` }),
  },
  telegram_links: {
    row: (w) => ({
      user_id: w.user.otherTechnician.id,
      code: `${MARK}-forged`,
      expires_at: "2099-01-01T00:00:00Z",
    }),
    key: ["user_id"],
    patch: { code: `${MARK}-tampered` },
    target: (w) => ({ user_id: w.user.technician.id }),
  },
};

const keyOf = (spec: ServerOnlyTable, row: Row) =>
  Object.fromEntries(spec.key.map((k) => [k, row[k] as string]));

const equipmentCode = () => `RBAC-${randomBytes(6).toString("hex")}`;

interface Resource {
  table: "customers" | "equipment";
  editColumn: "address" | "model";
  newRow: (w: World) => Row;
  /** The row of the technician's own ticket, so that they can at least see it. */
  target: (w: World) => string;
}

const RESOURCES: Resource[] = [
  {
    table: "customers",
    editColumn: "address",
    newRow: () => ({
      name: `${MARK}: new ${randomBytes(6).toString("hex")}`,
      address: "address",
    }),
    target: (w) => w.customer.a,
  },
  {
    table: "equipment",
    editColumn: "model",
    newRow: (w) => ({
      code: equipmentCode(),
      customer_id: w.customer.c,
      owner_company_id: w.company,
    }),
    // No ticket on it: a fridge with an open one cannot be archived.
    target: (w) => w.equipment.free,
  },
];

/** The operations of one resource, as one user, on the target row. */
function operations(w: World, resource: Resource, persona: keyof World["user"]) {
  const db = w.user[persona].client;
  const id = resource.target(w);
  const update = (patch: Row) => db.from(resource.table).update(patch).eq("id", id).select("id");
  const row = resource.newRow(w);
  const identity = "name" in row ? "name" : "code";
  return {
    insert: () => db.from(resource.table).insert(row),
    inserted: async () =>
      must(await w.admin.from(resource.table).select("id").eq(identity, row[identity] as string)),
    edit: () => update({ [resource.editColumn]: "changed" }),
    archive: () => update({ deleted_at: new Date().toISOString() }),
    restore: () => update({ deleted_at: null }),
    editAndArchive: () =>
      update({ [resource.editColumn]: "changed", deleted_at: new Date().toISOString() }),
    state: async () =>
      must(
        await w.admin
          .from(resource.table)
          .select(`${resource.editColumn}, deleted_at`)
          .eq("id", id)
          .single(),
      ) as unknown as Record<string, string | null>,
    reset: async () =>
      must(
        await w.admin
          .from(resource.table)
          .update({
            [resource.editColumn]: resource.table === "customers" ? "address" : "model",
            deleted_at: null,
          })
          .eq("id", id),
      ),
  };
}

export function writeTests(world: () => World) {
  describe("server-only tables: the service_role may do what is denied below", () => {
    test.each(Object.keys(SERVER_ONLY))("%s", async (table) => {
      const w = world();
      const spec = SERVER_ONLY[table];
      const row = spec.row(w);
      expect(must(await w.admin.from(table).insert(row).select())).toHaveLength(1);
      try {
        expect(
          must(await w.admin.from(table).update(spec.patch).match(keyOf(spec, row)).select()),
        ).toHaveLength(1);
      } finally {
        const patched = keyOf(spec, { ...row, ...spec.patch });
        expect(must(await w.admin.from(table).delete().match(patched).select())).toHaveLength(1);
      }
    });
  });

  describe.each([...SIGNED_IN, "anon" as const])("server-only tables as %s", (actor) => {
    test.each(Object.keys(SERVER_ONLY))("cannot insert, update or delete %s", async (table) => {
      const w = world();
      const spec = SERVER_ONLY[table];
      const db = actor === "anon" ? w.anon : w.user[actor].client;
      const row = spec.row(w);
      const target = spec.target(w);
      const read = async (match: Record<string, string>) =>
        must(await w.admin.from(table).select("*").match(match));

      const before = await read(target);
      expect(before?.length).toBeGreaterThan(0);

      expectDenied(await db.from(table).insert(row));
      expectDenied(await db.from(table).update(spec.patch).match(target));
      expectDenied(await db.from(table).delete().match(target));

      expect(await read(keyOf(spec, row))).toEqual([]);
      expect(await read(target)).toEqual(before);
    });
  });

  describe("privilege escalation", () => {
    test.each(SIGNED_IN)("%s cannot change their own role", async (role) => {
      const w = world();
      const { id, client } = w.user[role];
      const wanted = role === "super_admin" ? w.roleId.admin : w.roleId.super_admin;
      expectDenied(await client.from("profiles").update({ role_id: wanted }).eq("id", id));
      expectDenied(await client.from("profiles").upsert({ id, full_name: "x", role_id: wanted }));
      const profile = must(await w.admin.from("profiles").select("role_id").eq("id", id).single());
      expect(profile).toEqual({ role_id: w.roleId[role] });
    });

    test.each(SIGNED_IN)("%s cannot grant a permission to themselves", async (role) => {
      const w = world();
      const { id, client } = w.user[role];
      const row = { user_id: id, permission_key: "users.manage_admins", granted: true };
      expectDenied(await client.from("user_permissions").insert(row));
      // Turning the existing "taken away" row into a grant.
      expectDenied(
        await client.from("user_permissions").update({ granted: true }).eq("user_id", id),
      );
      const mine = must(
        await w.admin.from("user_permissions").select("granted").eq("user_id", id),
      );
      expect(mine).toEqual([{ granted: false }]);
    });

    test.each(SIGNED_IN)("%s cannot add a permission to their own role", async (role) => {
      const w = world();
      // A permission the role lacks; the super admin lacks only tickets.work.
      const permission_key: Permission =
        role === "super_admin" || role === "admin" ? "tickets.work" : "users.manage_admins";
      expect(PERMISSIONS_OF[role]).not.toContain(permission_key);
      const row = { role_id: w.roleId[role], permission_key };
      const result = await w.user[role].client.from("role_permissions").insert(row);
      // This is a seeded role: undo before asserting, in case the insert got through.
      const leaked = must(await w.admin.from("role_permissions").delete().match(row).select());
      expectDenied(result);
      expect(leaked).toEqual([]);
    });

    test("self sign-up is disabled", async () => {
      const { data, error } = await world().anon.auth.signUp({
        email: `signup-${randomBytes(4).toString("hex")}@${EMAIL_DOMAIN}`,
        password: randomBytes(24).toString("base64url"),
      });
      expect(error?.code).toBe("signup_disabled");
      expect(data.user).toBeNull();
    });
  });

  describe.each(RESOURCES)("$table", (resource) => {
    const { table, editColumn } = resource;
    const original = table === "customers" ? "address" : "model";

    // A store with equipment cannot be archived, so its fridge is elsewhere meanwhile.
    // The technician still sees the store through the ticket.
    const moveFridge = async (to: "a" | "c") => {
      if (table !== "customers") return;
      const { admin, customer, equipment } = world();
      must(await admin.from("equipment").update({ customer_id: customer[to] }).eq("id", equipment.a));
    };
    beforeAll(() => moveFridge("c"));
    afterAll(() => moveFridge("a"));

    describe.each(SIGNED_IN)("as %s", (role) => {
      const can = (action: string) =>
        (PERMISSIONS_OF[role] as readonly string[]).includes(`${table}.${action}`);

      test(`insert needs ${table}.create`, async () => {
        const ops = operations(world(), resource, role);
        const result = await ops.insert();
        if (can("create")) {
          expect(result.error).toBeNull();
          expect(await ops.inserted()).toHaveLength(1);
        } else {
          expectDenied(result);
          expect(await ops.inserted()).toEqual([]);
        }
      });

      test(`edit needs ${table}.edit`, async () => {
        const ops = operations(world(), resource, role);
        try {
          const result = await ops.edit();
          // RLS filters the row out: no error, zero rows.
          expect(must(result)).toHaveLength(can("edit") ? 1 : 0);
          expect((await ops.state())[editColumn]).toBe(can("edit") ? "changed" : original);
        } finally {
          await ops.reset();
        }
      });

      test(`archive and restore need ${table}.delete`, async () => {
        const ops = operations(world(), resource, role);
        const allowed = can("delete") ? 1 : 0;
        try {
          expect(must(await ops.archive())).toHaveLength(allowed);
          expect((await ops.state()).deleted_at === null).toBe(!allowed);

          must(
            await world()
              .admin.from(table)
              .update({ deleted_at: new Date().toISOString() })
              .eq("id", resource.target(world())),
          );
          expect(must(await ops.restore())).toHaveLength(allowed);
          expect((await ops.state()).deleted_at === null).toBe(Boolean(allowed));
        } finally {
          await ops.reset();
        }
      });

      test("hard delete is refused", async () => {
        const w = world();
        // A row nothing refers to, so that only the permission can stop the delete.
        const { id } = must(
          await w.admin.from(table).insert(resource.newRow(w)).select("id").single(),
        ) as { id: string };
        expectDenied(await w.user[role].client.from(table).delete().eq("id", id));
        // Positive control: the row was still there and can be deleted by the server.
        expect(must(await w.admin.from(table).delete().eq("id", id).select("id"))).toHaveLength(1);
      });
    });

    test("anon cannot insert, update or delete", async () => {
      const w = world();
      const id = resource.target(w);
      const read = async () => must(await w.admin.from(table).select("*").eq("id", id));
      const row = resource.newRow(w);
      const identity = table === "customers" ? "name" : "code";
      const before = await read();
      expect(before).toHaveLength(1);

      expectDenied(await w.anon.from(table).insert(row));
      expectDenied(await w.anon.from(table).update({ [editColumn]: "changed" }).eq("id", id));
      expectDenied(await w.anon.from(table).delete().eq("id", id));

      const inserted = w.admin.from(table).select("id").eq(identity, row[identity] as string);
      expect(must(await inserted)).toEqual([]);
      expect(await read()).toEqual(before);
    });

    describe("each permission on its own (other staff with one override)", () => {
      const withOnly = (action: string, fn: (ops: ReturnType<typeof operations>) => Promise<void>) =>
        withOverrides(world(), "staff", { [`${table}.${action}`]: true }, async () => {
          const ops = operations(world(), resource, "staff");
          try {
            await fn(ops);
          } finally {
            await ops.reset();
          }
        });
      const untouched = { [editColumn]: original, deleted_at: null };

      test(".create allows insert only", async () => {
        await withOnly("create", async (ops) => {
          expect((await ops.insert()).error).toBeNull();
          expect(await ops.inserted()).toHaveLength(1);
          expect(must(await ops.edit())).toEqual([]);
          expect(must(await ops.archive())).toEqual([]);
          expect(await ops.state()).toEqual(untouched);
        });
      });

      test(".edit does not allow archiving, restoring or inserting", async () => {
        await withOnly("edit", async (ops) => {
          expectDenied(await ops.insert());
          expectDenied(await ops.archive());
          expectDenied(await ops.editAndArchive());
          expect(await ops.state()).toEqual(untouched);

          expect(must(await ops.edit())).toHaveLength(1);

          const archivedAt = new Date().toISOString();
          must(
            await world()
              .admin.from(table)
              .update({ deleted_at: archivedAt })
              .eq("id", resource.target(world())),
          );
          expectDenied(await ops.restore());
          expect((await ops.state()).deleted_at).not.toBeNull();
        });
      });

      test(".delete does not allow editing or inserting", async () => {
        await withOnly("delete", async (ops) => {
          expectDenied(await ops.insert());
          expectDenied(await ops.edit());
          expectDenied(await ops.editAndArchive());
          expect(await ops.state()).toEqual(untouched);

          expect(must(await ops.archive())).toHaveLength(1);
          expect(must(await ops.restore())).toHaveLength(1);
        });
      });
    });
  });

  describe("columns that users never choose (as super admin)", () => {
    const forged = "00000000-0000-4000-8000-00000000f0f0";
    const longAgo = "2000-01-01T00:00:00Z";
    let rows: { customers: Row; equipment: Row };
    const db = () => world().user.super_admin.client;

    beforeAll(() => {
      rows = {
        customers: RESOURCES[0].newRow(world()),
        equipment: RESOURCES[1].newRow(world()),
      };
    });
    afterAll(async () => {
      // Only if a forbidden insert got through.
      must(await world().admin.from("equipment").delete().eq("code", rows.equipment.code as string));
      must(await world().admin.from("customers").delete().eq("name", rows.customers.name as string));
    });

    test.each([
      ["equipment", "qr_token", "chosen-token"],
      ["equipment", "id", forged],
      ["equipment", "created_at", longAgo],
      ["equipment", "deleted_at", longAgo],
      ["customers", "id", forged],
      ["customers", "created_at", longAgo],
      ["customers", "deleted_at", longAgo],
    ] as const)("insert into %s cannot set %s", async (table, name, value) => {
      expectDenied(await db().from(table).insert({ ...rows[table], [name]: value }));
    });

    test.each([
      ["equipment", "qr_token", "chosen-token"],
      ["equipment", "id", forged],
      ["equipment", "created_at", longAgo],
      ["equipment", "updated_at", longAgo],
      ["customers", "id", forged],
      ["customers", "created_at", longAgo],
      ["customers", "updated_at", longAgo],
    ] as const)("update of %s cannot change %s", async (table, name, value) => {
      const w = world();
      const id = table === "equipment" ? w.equipment.a : w.customer.a;
      const read = async () => must(await w.admin.from(table).select("*").eq("id", id).single());
      const before = await read();
      expectDenied(await db().from(table).update({ [name]: value }).eq("id", id));
      expect(await read()).toEqual(before);
    });

    test("a new fridge gets its code and random qr_token from the database", async () => {
      const w = world();
      const insert = async () =>
        must(
          await db()
            .from("equipment")
            .insert({ customer_id: w.customer.c, owner_company_id: w.company })
            .select("code, qr_token")
            .single(),
        ) as { code: string; qr_token: string };
      const first = await insert();
      const second = await insert();
      expect(first.code).toMatch(/^AZ-\d{6}$/);
      expect(first.qr_token).toMatch(/^[0-9a-f]{32}$/);
      expect(second.qr_token).not.toBe(first.qr_token);
    });
  });
}
