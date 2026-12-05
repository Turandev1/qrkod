import Link from "next/link";
import { ADMIN_SECTIONS } from "@/lib/admin/sections";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";

export default async function AdminPage() {
  const user = await requirePermission("users.view");

  return (
    <>
      <div className="page-head">
        <h1>{az.sections.admin}</h1>
      </div>
      <div className="card-grid">
        {ADMIN_SECTIONS.filter((s) => user.permissions.has(s.permission)).map((s) => (
          <Link key={s.href} href={s.href} className="card tile">
            {s.label}
          </Link>
        ))}
      </div>
    </>
  );
}
