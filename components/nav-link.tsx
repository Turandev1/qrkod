"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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
    </Link>
  );
}
