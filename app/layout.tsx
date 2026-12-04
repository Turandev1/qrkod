import type { Metadata, Viewport } from "next";
import { az } from "@/lib/i18n/az";
import "./globals.css";

export const metadata: Metadata = { title: az.appName };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="az">
      <body>{children}</body>
    </html>
  );
}
