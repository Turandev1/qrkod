// my_permissions, has_permission, is_active_user and can_manage_role, per role.
import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import { PERMISSIONS, ROLE_KEYS, ROLE_PERMISSIONS } from "@/lib/rbac/permissions";
import { column, must, PERMISSIONS_OF, SIGNED_IN, type SignedIn, type World } from "../fixtures";

const sorted = (values: readonly string[]) => [...values].sort();

/** Which roles each actor may give to (or manage on) an account. */
const MANAGEABLE: Record<SignedIn, readonly SignedIn[]> = {
  super_admin: ["admin", "staff", "technician"],
  admin: ["staff", "technician"],
  staff: [],
  technician: [],
};

export function functionTests(world: () => World) {
  describe("reference data", () => {
    test("the roles equal ROLE_KEYS: there is no dispatcher role", async () => {
      const result = await world()
        .admin.from("roles")
        .select("key")
        .not("key", "like", "rbac\\_suite%");
      expect(column(result, "key")).toEqual(sorted(ROLE_KEYS));
    });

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

  describe.each(SIGNED_IN)("permission functions as %s", (role) => {
    const db = () => world().user[role].client;

    test("my_permissions equals ROLE_PERMISSIONS exactly", async () => {
      const mine = must(await db().rpc("my_permissions")) as string[];
      expect([...mine].sort()).toEqual(sorted(PERMISSIONS_OF[role]));
    });

    test("has_permission agrees for every permission and is false for an unknown one", async () => {
      const perms = [...PERMISSIONS, "tickets.unknown"];
      const answers = await Promise.all(
        perms.map(async (perm) => [perm, must(await db().rpc("has_permission", { perm }))]),
      );
      const allowed: readonly string[] = PERMISSIONS_OF[role];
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
      for (const target of SIGNED_IN) {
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
