import type { SupabaseClient } from "@supabase/supabase-js";
import type { Permission } from "@/lib/rbac/permissions";
import type { Database } from "@/lib/supabase/database.types";
import type { CurrentUser } from "./types";

/**
 * The active user behind the client's session, or null: no valid session, no profile,
 * deactivated or archived. Throws when that cannot be determined (network, database),
 * so an outage never looks like a logout and never grants access.
 */
export async function loadCurrentUser(
  supabase: SupabaseClient<Database>,
): Promise<CurrentUser | null> {
  // getUser asks the Auth server; the cookie alone is not trusted.
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    // 4xx: the session is missing, expired or revoked. 429 says nothing about it.
    const { status } = error;
    if (status && status >= 400 && status < 500 && status !== 429) return null;
    throw error;
  }

  const [profile, permissions] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, phone, is_active, deleted_at")
      .eq("id", data.user.id)
      .maybeSingle(),
    supabase.rpc("my_permissions"),
  ]);
  if (profile.error) throw new Error("Could not read the profile", { cause: profile.error });
  if (permissions.error) {
    throw new Error("Could not read the permissions", { cause: permissions.error });
  }
  if (!profile.data?.is_active || profile.data.deleted_at) return null;

  return {
    id: data.user.id,
    fullName: profile.data.full_name,
    phone: profile.data.phone,
    permissions: new Set(permissions.data as Permission[]),
  };
}
