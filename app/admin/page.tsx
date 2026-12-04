import Link from "next/link";
import { ADMIN_SECTIONS } from "@/lib/admin/sections";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";

export default async function AdminPage() {
  const user = await requirePermission("users.view");

  return (
    <>
      <h1>{az.sections.admin}</h1>
      <ul>
        {ADMIN_SECTIONS.filter((s) => user.permissions.has(s.permission)).map((s) => (
          <li key={s.href}>
            <Link href={s.href}>{s.label}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}
