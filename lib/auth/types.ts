import type { Permission } from "@/lib/rbac/permissions";

export interface CurrentUser {
  id: string;
  fullName: string;
  phone: string | null;
  /** Read from the database on every request. */
  permissions: ReadonlySet<Permission>;
}
