"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { az } from "@/lib/i18n/az";

// Pages are rendered on request and have no loading.tsx (it would turn a 404 into a 200),
// so without this a click shows nothing until the whole page has arrived.
function Pending() {
  const { pending } = useLinkStatus();
  return (
    pending && <span className="spinner nav-pending" role="status" aria-label={az.common.pending} />
  );
}

export function NavLink({
  href,
  also = [],
  children,
}: {
  href: string;
  also?: readonly string[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const current = [href, ...also].some((p) => pathname === p || pathname.startsWith(`${p}/`));
  return (
    <Link href={href} aria-current={current ? "page" : undefined}>
      {children}
      <Pending />
    </Link>
  );
}
