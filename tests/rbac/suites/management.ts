// can_manage_user, permissions_of and revoke_sessions (account management).
import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import {
  expectDenied,
  MARK,
  must,
  SIGNED_IN,
  withOverrides,
  type Persona,
  type SignedIn,
  type World,
} from "../fixtures";

const TARGETS = SIGNED_IN;

/** Which of TARGETS each actor may change. Nobody changes themselves. */
const MANAGEABLE: Record<SignedIn, readonly Persona[]> = {
  super_admin: ["admin", "staff", "technician"],
  admin: ["staff", "technician"],
  staff: [],
  technician: [],
};

export function managementTests(world: () => World) {
  const ask = async (actor: Persona, target: Persona) =>
    must(
      await world().user[actor].client.rpc("can_manage_user", {
        target_id: world().user[target].id,
      }),
    );

  describe("archive rules", () => {
    const now = () => new Date().toISOString();

    test("a store with equipment cannot be archived, even by service_role", async () => {
      const result = await world()
        .admin.from("customers")
        .update({ deleted_at: now() })
        .eq("id", world().customer.b);
      expect(result.error?.code).toBe("23001");
    });

    test("no equipment can be added or moved to an archived store", async () => {
      const { admin, company, customer, equipment } = world();
      const archived = randomUUID();
      must(
        await admin
          .from("customers")
          .insert({ id: archived, name: `${MARK}: archived`, address: "a", deleted_at: now() }),
      );
      const added = await admin.from("equipment").insert({
        code: `RBAC-${archived}`,
        customer_id: archived,
        owner_company_id: company,
      });
      expect(added.error?.code).toBe("23001");
      const moved = await admin
        .from("equipment")
        .update({ customer_id: archived })
        .eq("id", equipment.free);
      expect(moved.error?.code).toBe("23001");
      const unchanged = must(
        await admin.from("equipment").select("customer_id").eq("id", equipment.free).single(),
      );
      expect(unchanged).toEqual({ customer_id: customer.c });
    });
  });

  describe("account management", () => {
    test.each(SIGNED_IN)("can_manage_user as %s", async (actor) => {
      for (const target of TARGETS) {
        expect(await ask(actor, target), `${actor} -> ${target}`).toBe(
          MANAGEABLE[actor].includes(target),
        );
      }
    });

    test.each(SIGNED_IN)("manageable_user_ids as %s", async (actor) => {
      const ids = must(await world().user[actor].client.rpc("manageable_user_ids"));
      for (const target of TARGETS) {
        expect(ids.includes(world().user[target].id), `${actor} -> ${target}`).toBe(
          MANAGEABLE[actor].includes(target),
        );
      }
    });

    test("anon cannot ask who can be managed", async () => {
      expectDenied(await world().anon.rpc("manageable_user_ids"));
    });

    test("an account that was given user management counts as an admin", async () => {
      await withOverrides(world(), "staff", { "users.edit": true }, async () => {
        expect(await ask("admin", "staff")).toBe(false);
        expect(await ask("super_admin", "staff")).toBe(true);
      });
    });

    test("nobody manages an account that can do more than they can", async () => {
      await withOverrides(world(), "admin", { "reports.view": false }, async () => {
        await withOverrides(world(), "staff", { "reports.view": true }, async () => {
          expect(await ask("admin", "staff")).toBe(false);
        });
      });
    });

    test("nobody gives a role that can do more than they can", async () => {
      const canGive = async (role: SignedIn) =>
        must(
          await world().user.admin.client.rpc("can_manage_role", {
            target_role_id: world().roleId[role],
          }),
        );
      await withOverrides(world(), "admin", { "tickets.close": false }, async () => {
        expect(await canGive("staff")).toBe(false);
        // tickets.work does not count: only technicians have it.
        expect(await canGive("technician")).toBe(true);
      });
    });

    test("users.edit taken away means nobody can be managed", async () => {
      await withOverrides(world(), "admin", { "users.edit": false }, async () => {
        expect(await ask("admin", "technician")).toBe(false);
      });
    });

    test.each(SIGNED_IN)("%s cannot call the server-only functions", async (role) => {
      const db = world().user[role].client;
      const target_id = world().user.technician.id;
      expectDenied(await db.rpc("permissions_of", { target_id }));
      expectDenied(await db.rpc("revoke_sessions", { target_id }));
    });

    // Last: it ends the orphan user's session.
    test("revoke_sessions ends the session and its refresh token", async () => {
      const { id, client } = world().user.orphan;
      const before = await client.auth.getSession();
      const refresh_token = before.data.session!.refresh_token;
      expect((await client.auth.getUser()).error).toBeNull();

      must(await world().admin.rpc("revoke_sessions", { target_id: id }));

      expect((await client.auth.getUser()).error).not.toBeNull();
      expect((await client.auth.refreshSession({ refresh_token })).error).not.toBeNull();
    });
  });
}
