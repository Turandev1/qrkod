import Link from "next/link";
import { NavLink } from "@/components/nav-link";
import { ADMIN_SECTIONS } from "@/lib/admin/sections";
import { signOut } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";

// Only the frame. Every page and action under /admin checks its own permission.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="shell">
      <header className="topbar">
        <Link href="/" className="brand">
          {az.appName}
        </Link>
        <nav>
          {ADMIN_SECTIONS.filter((s) => user.permissions.has(s.permission)).map((s) => (
            <NavLink key={s.href} href={s.href}>
              {s.label}
            </NavLink>
          ))}
        </nav>
        <span className="who">{user.fullName}</span>
        <form action={signOut}>
          <button type="submit" className="secondary">
            {az.auth.signOut}
          </button>
        </form>
      </header>
      <main className="content">{children}</main>
    </div>
  );
}
