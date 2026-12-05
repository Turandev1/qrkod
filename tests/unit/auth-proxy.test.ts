import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { describe, expect, test } from "vitest";
import { config } from "@/proxy";

const runsOn = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url });

describe("proxy matcher", () => {
  test.each([
    "/",
    "/login",
    "/admin",
    "/admin/users",
    "/admin/requests",
    "/tech",
    "/reports",
    "/settings",
  ])("runs on %s", (url) => expect(runsOn(url)).toBe(true));

  test.each([
    "/s/0123456789abcdef",
    "/api/telegram/webhook",
    "/api/notifications",
    "/_next/static/chunks/app.js",
    "/_next/image",
    "/favicon.ico",
    "/logo.png",
  ])("skips %s", (url) => expect(runsOn(url)).toBe(false));
});
