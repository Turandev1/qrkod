// Losing access with an already issued session, and user_permissions overrides.
import { describe, expect, test } from "vitest";
import { PERMISSIONS, ROLE_KEYS, ROLE_PERMISSIONS, type RoleKey } from "@/lib/rbac/permissions";
import { column, expectDenied, MARK, must, withOverrides, type World } from "../fixtures";
import { READABLE_TABLES } from "./reads";

const BLOCKS = {
  deactivated: { blocked: { is_active: false }, restored: { is_active: true } },
  archived: { blocked: { deleted_at: new Date().toISOString() }, restored: { deleted_at: null } },
};

const myPermissions = async (w: World, role: RoleKey) =>
  (must(await w.user[role].client.rpc("my_permissions")) as string[]).sort();

const has = async (w: World, role: RoleKey, perm: string) =>
  must(await w.user[role].client.rpc("has_permission", { perm }));

const canManage = async (w: World, role: RoleKey, target: RoleKey) =>
  must(
    await w.user[role].client.rpc("can_manage_role", { target_role_id: w.roleId[target] }),
  );

/** Which of the fixture rows (by column) the user sees. */
const sees = async (w: World, role: RoleKey, table: string) => {
  const spec = READABLE_TABLES[table];
  return column(
    await w.user[role].client
      .from(table)
      .select(spec.column)
      .in(spec.column, spec.fixtures(w)),
    spec.column,
  );
};

export function accessTests(world: () => World) {
  describe.each(Object.entries(BLOCKS))("%s user, session issued before", (_name, block) => {
    test.each(ROLE_KEYS)("%s loses all access at once", async (role) => {
      const w = world();
      const { id, client: db } = w.user[role];
      const setProfile = async (patch: object) =>
        must(await w.admin.from("profiles").update(patch).eq("id", id));
      // Positive control, before.
      expect(await myPermissions(w, role)).toEqual([...ROLE_PERMISSIONS[role]].sort());
      expect(must(await db.from("tickets").select("id").eq("id", w.ticket.a))).toHaveLength(1);

      try {
        await setProfile(block.blocked);

        expect(await myPermissions(w, role)).toEqual([]);
        expect(await has(w, role, ROLE_PERMISSIONS[role][0])).toBe(false);
        expect(await canManage(w, role, "technician")).toBe(false);
        expect(must(await db.rpc("is_active_user"))).toBe(false);

        for (const table of Object.keys(READABLE_TABLES)) {
          // Only the own profile row stays, so the app can notice.
          const expected = table === "profiles" ? [expect.objectContaining({ id })] : [];
          expect(must(await db.from(table).select("*")), table).toEqual(expected);
        }
        expectDenied(await db.from("outbox").select("id"));

        const name = `${MARK}: by blocked ${role}`;
        expectDenied(await db.from("customers").insert({ name, address: "address" }));
        const edit = (table: string, rowId: string, patch: object) =>
          db.from(table).update(patch).eq("id", rowId).select("id");
        expect(must(await edit("customers", w.customer.a, { address: "changed" }))).toEqual([]);
        expect(must(await edit("equipment", w.equipment.a, { model: "changed" }))).toEqual([]);
        // Cannot undo it.
        expectDenied(await db.from("profiles").update(block.restored).eq("id", id));

        expect(must(await w.admin.from("customers").select("id").eq("name", name))).toEqual([]);
        expect(
          must(await w.admin.from("customers").select("address").eq("id", w.customer.a).single()),
        ).toEqual({ address: "address" });
        expect(
          must(await w.admin.from("equipment").select("model").eq("id", w.equipment.a).single()),
        ).toEqual({ model: "model" });
        expect(
          must(
            await w.admin.from("profiles").select("is_active, deleted_at").eq("id", id).single(),
          ),
        ).not.toEqual({ is_active: true, deleted_at: null });
      } finally {
        await setProfile(block.restored);
      }
      expect(await myPermissions(w, role)).toEqual([...ROLE_PERMISSIONS[role]].sort());
    });
  });

  describe("user_permissions overrides", () => {
    test("a grant takes effect and disappears with the row", async () => {
      const w = world();
      const all = Object.values(w.customer).sort();
      expect(await has(w, "technician", "customers.view")).toBe(false);
      await withOverrides(w, "technician", { "customers.view": true }, async () => {
        expect(await has(w, "technician", "customers.view")).toBe(true);
        expect(await myPermissions(w, "technician")).toEqual(["customers.view", "tickets.work"]);
        expect(await sees(w, "technician", "customers")).toEqual(all);
      });
      expect(await has(w, "technician", "customers.view")).toBe(false);
      expect(await sees(w, "technician", "customers")).toEqual([w.customer.a]);
    });

    test("a technician cannot be granted a view of other people's tickets", async () => {
      const w = world();
      const overrides = { "tickets.view": true, "tickets.assign": true };
      await withOverrides(w, "technician", overrides, async () => {
        expect(await myPermissions(w, "technician")).toEqual(["tickets.work"]);
        expect(await sees(w, "technician", "tickets")).toHaveLength(1);
        expect(await sees(w, "technician", "profiles")).toEqual([w.user.technician.id]);
      });
    });

    test("revoking tickets.view hides tickets and everything under them", async () => {
      const w = world();
      const tables = ["tickets", "ticket_events", "attachments"];
      await withOverrides(w, "dispatcher", { "tickets.view": false }, async () => {
        expect(await has(w, "dispatcher", "tickets.view")).toBe(false);
        for (const table of tables) expect(await sees(w, "dispatcher", table), table).toEqual([]);
        expect(await sees(w, "dispatcher", "profiles")).toEqual([w.user.dispatcher.id]);
        // Other permissions are untouched.
        expect(await sees(w, "dispatcher", "customers")).toHaveLength(3);
      });
      for (const table of tables) expect(await sees(w, "dispatcher", table)).toHaveLength(3);
    });

    test("revoking tickets.work takes the technician's own tickets away", async () => {
      const w = world();
      const tables = ["tickets", "ticket_events", "attachments", "customers", "equipment"];
      await withOverrides(w, "technician", { "tickets.work": false }, async () => {
        expect(await myPermissions(w, "technician")).toEqual([]);
        for (const table of tables) expect(await sees(w, "technician", table), table).toEqual([]);
      });
      for (const table of tables) expect(await sees(w, "technician", table)).toHaveLength(1);
    });

    test("revoking from an admin blocks writes and account management", async () => {
      const w = world();
      const overrides = { "users.create": false, "users.edit": false, "customers.create": false };
      const name = `${MARK}: by restricted admin`;
      await withOverrides(w, "admin", overrides, async () => {
        expect(await canManage(w, "admin", "technician")).toBe(false);
        expectDenied(
          await w.user.admin.client.from("customers").insert({ name, address: "address" }),
        );
      });
      expect(await canManage(w, "admin", "technician")).toBe(true);
      expect(must(await w.admin.from("customers").select("id").eq("name", name))).toEqual([]);
    });

    test("users.create given to a dispatcher manages non-admin roles only", async () => {
      const w = world();
      await withOverrides(w, "dispatcher", { "users.create": true }, async () => {
        expect(await canManage(w, "dispatcher", "technician")).toBe(true);
        expect(await canManage(w, "dispatcher", "dispatcher")).toBe(true);
        expect(await canManage(w, "dispatcher", "admin")).toBe(false);
        expect(await canManage(w, "dispatcher", "super_admin")).toBe(false);
      });
      expect(await canManage(w, "dispatcher", "technician")).toBe(false);
    });

    test("users.manage_admins given to an admin never reaches super_admin", async () => {
      const w = world();
      await withOverrides(w, "admin", { "users.manage_admins": true }, async () => {
        expect(await canManage(w, "admin", "admin")).toBe(true);
        expect(await canManage(w, "admin", "super_admin")).toBe(false);
      });
      expect(await canManage(w, "admin", "admin")).toBe(false);
    });

    test("overrides are ignored for super_admin", async () => {
      const w = world();
      const overrides = Object.fromEntries(
        PERMISSIONS.map((p) => [p, p === "tickets.work"]),
      ) as Record<string, boolean>;
      await withOverrides(w, "super_admin", overrides, async () => {
        expect(await myPermissions(w, "super_admin")).toEqual(
          [...ROLE_PERMISSIONS.super_admin].sort(),
        );
        expect(await has(w, "super_admin", "tickets.work")).toBe(false);
        expect(await has(w, "super_admin", "users.manage_admins")).toBe(true);
        expect(await canManage(w, "super_admin", "admin")).toBe(true);
        expect(await sees(w, "super_admin", "tickets")).toHaveLength(3);
      });
    });
  });
}
