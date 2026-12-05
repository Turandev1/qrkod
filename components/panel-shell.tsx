import Link from "next/link";
import { NavLink } from "@/components/nav-link";
import { SidebarMenu } from "@/components/sidebar-menu";
import { ADMIN_SECTIONS } from "@/lib/navigation";
import { signOut } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azTech } from "@/lib/i18n/az/tech";

// Only the frame of a signed-in area. Every page and action inside checks its own permission.
export async function PanelShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link href="/" className="brand">
          {az.appName}
        </Link>
        <SidebarMenu>
          <nav>
            {user.permissions.has("tickets.work") && (
              <NavLink href="/tech">{azTech.title}</NavLink>
            )}
            {ADMIN_SECTIONS.filter((s) => user.permissions.has(s.permission)).map((s) => (
              <NavLink key={s.href} href={s.href} also={s.also}>
                {s.label}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar__user">
            <span className="who" title={user.fullName}>
              {user.fullName}
            </span>
            <form action={signOut}>
              <button type="submit" className="secondary small">
                {az.auth.signOut}
              </button>
            </form>
          </div>
        </SidebarMenu>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}
