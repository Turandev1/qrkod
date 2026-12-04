import "server-only";
import { PHONE_EMAIL_DOMAIN } from "@/lib/auth/identifier";
import type { Permission } from "@/lib/rbac/permissions";
import type { createClient } from "@/lib/supabase/server";

type Db = Awaited<ReturnType<typeof createClient>>;

// Whoever holds it works in the field and signs in by phone.
const TECHNICIAN: Permission = "tickets.work";

export const isPhoneLogin = (email: string | undefined) =>
  !!email?.endsWith(`@${PHONE_EMAIL_DOMAIN}`);

export const isBanned = (bannedUntil: string | undefined) =>
  !!bannedUntil && Date.parse(bannedUntil) > Date.now();

/** Whether an account with this role must have a phone; null when that could not be read. */
export async function needsPhone(db: Db, roleId: string): Promise<boolean | null> {
  const { data, error } = await db
    .from("role_permissions")
    .select("permission_key")
    .eq("role_id", roleId)
    .eq("permission_key", TECHNICIAN);
  if (error) {
    console.error("Could not read the role:", error.code, error.message);
    return null;
  }
  return data.length > 0;
}

/** Roles the signed-in user may give, plus `keep` (the role an account already has). */
export async function assignableRoles(db: Db, keep?: string) {
  const roles = await db
    .from("roles")
    .select("id, name, role_permissions(permission_key)")
    .order("name");
  if (roles.error) throw new Error("Could not read the roles", { cause: roles.error });

  const allowed = await Promise.all(
    roles.data.map(async ({ id }) => {
      if (id === keep) return true;
      const { data, error } = await db.rpc("can_manage_role", { target_role_id: id });
      if (error) throw new Error("Could not check the role", { cause: error });
      return data === true;
    }),
  );
  return roles.data
    .filter((_, i) => allowed[i])
    .map((role) => ({
      id: role.id,
      name: role.name,
      byPhone: role.role_permissions.some((p) => p.permission_key === TECHNICIAN),
    }));
}
