"use client";

import { useState } from "react";
import { az } from "@/lib/i18n/az";

/** The sidebar's contents: always shown on wide screens, behind a button on narrow ones. */
export function SidebarMenu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="sidebar__toggle secondary small"
        aria-expanded={open}
        aria-controls="sidebar-menu"
        onClick={() => setOpen(!open)}
      >
        <span aria-hidden="true">☰</span>
        {az.nav.menu}
      </button>
      <div
        id="sidebar-menu"
        className="sidebar__menu"
        data-open={open}
        // The layout stays mounted on navigation, so a followed link closes the menu itself.
        onClick={(event) => {
          if ((event.target as Element).closest("a")) setOpen(false);
        }}
      >
        {children}
      </div>
    </>
  );
}
