// Permission names and the default set of each role. The database
// (supabase/migrations) is what enforces them; tests/rbac checks that it matches this file.
// Code must check permissions, never role names.

export const PERMISSIONS = [
  "tickets.view",
  "tickets.accept",
  "tickets.assign",
  "tickets.cancel",
  "tickets.close",
  "tickets.note",
  // Marks a technician: can be assigned a ticket and works only on their own tickets.
  "tickets.work",
  "users.view",
  "users.create",
  "users.edit",
  "users.delete",
  // Create or change admin accounts.
  "users.manage_admins",
  "customers.view",
  "customers.create",
  "customers.edit",
  "customers.delete",
  "equipment.view",
  "equipment.create",
  "equipment.edit",
  "equipment.delete",
  "equipment.print_qr",
  "reports.view",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_KEYS = ["super_admin", "admin", "dispatcher", "technician"] as const;

export type RoleKey = (typeof ROLE_KEYS)[number];

export const ROLE_PERMISSIONS: Record<RoleKey, readonly Permission[]> = {
  super_admin: PERMISSIONS.filter((p) => p !== "tickets.work"),
  admin: PERMISSIONS.filter((p) => p !== "tickets.work" && p !== "users.manage_admins"),
  dispatcher: [
    "tickets.view",
    "tickets.accept",
    "tickets.assign",
    "tickets.cancel",
    "tickets.close",
    "tickets.note",
    "customers.view",
    "equipment.view",
  ],
  technician: ["tickets.work"],
};
