import { az } from "@/lib/i18n/az";
import type { Permission } from "@/lib/rbac/permissions";

interface Section {
  href: string;
  label: string;
  permission: Permission;
  /** Other pages that belong to the section, for highlighting it in the menu. */
  also?: readonly string[];
}

/** The panel's sections; each is shown to whoever holds its permission. */
export const ADMIN_SECTIONS: readonly Section[] = [
  { href: "/admin/requests", label: az.nav.requests, permission: "tickets.view" },
  { href: "/admin/users", label: az.nav.users, permission: "users.view" },
  // The fridges of a store are managed from the store.
  {
    href: "/admin/customers",
    label: az.nav.customers,
    permission: "customers.view",
    also: ["/admin/equipment"],
  },
  { href: "/admin/qr", label: az.nav.qr, permission: "equipment.print_qr" },
  { href: "/reports", label: az.nav.reports, permission: "reports.view" },
];
