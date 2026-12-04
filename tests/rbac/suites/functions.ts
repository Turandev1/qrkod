// my_permissions, has_permission, is_active_user and can_manage_role, per role.
import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import { PERMISSIONS, ROLE_KEYS, ROLE_PERMISSIONS, type RoleKey } from "@/lib/rbac/permissions";
import { column, must, type World } from "../fixtures";

const sorted = (values: readonly string[]) => [...values].sort();

/** Which roles each actor may give to (or manage on) an account. */
const MANAGEABLE: Record<RoleKey, readonly RoleKey[]> = {
  super_admin: ["admin", "dispatcher", "technician"],
  admin: ["dispatcher", "technician"],
  dispatcher: [],
  technician: [],
};

export function functionTests(world: () => World) {
  describe("reference data", () => {
    test("the permissions table equals PERMISSIONS", async () => {
      const result = await world()
        .admin.from("permissions")
        .select("key")
        .not("key", "like", "rbac\\_suite%");
      expect(column(result, "key")).toEqual(sorted(PERMISSIONS));
    });

    test.each(ROLE_KEYS)("role_permissions of %s equals ROLE_PERMISSIONS", async (role) => {
      const result = await world()
        .admin.from("role_permissions")
        .select("permission_key")
        .eq("role_id", world().roleId[role]);
      expect(column(result, "permission_key")).toEqual(sorted(ROLE_PERMISSIONS[role]));
    });
  });

  describe.each(ROLE_KEYS)("permission functions as %s", (role) => {
    const db = () => world().user[role].client;

    test("my_permissions equals ROLE_PERMISSIONS exactly", async () => {
      const mine = must(await db().rpc("my_permissions")) as string[];
      expect([...mine].sort()).toEqual(sorted(ROLE_PERMISSIONS[role]));
    });

    test("has_permission agrees for every permission and is false for an unknown one", async () => {
      const perms = [...PERMISSIONS, "tickets.unknown"];
      const answers = await Promise.all(
        perms.map(async (perm) => [perm, must(await db().rpc("has_permission", { perm }))]),
      );
      const allowed: readonly string[] = ROLE_PERMISSIONS[role];
      expect(Object.fromEntries(answers)).toEqual(
        Object.fromEntries(perms.map((p) => [p, allowed.includes(p)])),
      );
    });

    test("is_active_user is true", async () => {
      expect(must(await db().rpc("is_active_user"))).toBe(true);
    });

    test("can_manage_role", async () => {
      const ask = async (target_role_id: string) =>
        must(await db().rpc("can_manage_role", { target_role_id }));
      for (const target of ROLE_KEYS) {
        expect(await ask(world().roleId[target]), `${role} -> ${target}`).toBe(
          MANAGEABLE[role].includes(target),
        );
      }
      expect(await ask(randomUUID()), "unknown role").toBe(false);
    });
  });

  test("an Auth user without a profile has no permissions", async () => {
    const db = world().user.orphan.client;
    expect(must(await db.rpc("my_permissions"))).toEqual([]);
    expect(must(await db.rpc("has_permission", { perm: "tickets.view" }))).toBe(false);
    expect(must(await db.rpc("is_active_user"))).toBe(false);
    expect(
      must(await db.rpc("can_manage_role", { target_role_id: world().roleId.technician })),
    ).toBe(false);
  });
}
