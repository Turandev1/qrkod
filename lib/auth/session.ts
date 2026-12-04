import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { Permission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";
import { loadCurrentUser } from "./load-user";
import type { CurrentUser } from "./types";

/** Read once per request; nothing is kept between requests. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  return loadCurrentUser(await createClient());
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requirePermission(permission: Permission): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.permissions.has(permission)) notFound();
  return user;
}
