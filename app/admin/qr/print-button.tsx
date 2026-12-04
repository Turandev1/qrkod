"use client";

import { azQr } from "@/lib/i18n/az-qr";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()}>
      {azQr.print}
    </button>
  );
}
