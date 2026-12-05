import type { Metadata, Viewport } from "next";
import { az } from "@/lib/i18n/az";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: az.appName, template: `%s · ${az.appName}` },
  applicationName: az.appName,
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="az">
      <body>{children}</body>
    </html>
  );
}