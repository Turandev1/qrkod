import { az } from "@/lib/i18n/az";
import type { Permission } from "@/lib/rbac/permissions";

/** The panel's sections; each is shown to whoever holds its permission. */
export const ADMIN_SECTIONS: readonly { href: string; label: string; permission: Permission }[] = [
  { href: "/admin/users", label: az.nav.users, permission: "users.view" },
  { href: "/admin/customers", label: az.nav.customers, permission: "customers.view" },
  { href: "/admin/equipment", label: az.nav.equipment, permission: "equipment.view" },
  { href: "/admin/qr", label: az.nav.qr, permission: "equipment.print_qr" },
  { href: "/admin/requests", label: az.nav.dispatch, permission: "tickets.view" },
  { href: "/reports", label: az.nav.reports, permission: "reports.view" },
];
