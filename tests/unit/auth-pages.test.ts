// Fails if a section page loses its guard or gets the wrong permission.
import { AuthSessionMissingError } from "@supabase/supabase-js";
import { describe, expect, test, vi } from "vitest";
import AdminPage from "@/app/admin/page";
import RequestPage from "@/app/admin/requests/[id]/page";
import RequestsPage from "@/app/admin/requests/page";
import ReportsPage from "@/app/reports/page";
import TechTicketPage from "@/app/tech/[id]/page";
import TechPage from "@/app/tech/page";
import { ROLE_KEYS, ROLE_PERMISSIONS, type RoleKey } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/tickets/technicians", () => ({ listAssignableTechnicians: async () => [] }));

/** Accepts any chain of filters and resolves to the given rows. */
function query(data: unknown) {
  const result = { data, error: null };
  const builder: object = new Proxy(
    {},
    {
      get: (_target, name) => {
        if (name === "then") return (resolve: (value: unknown) => void) => resolve(result);
        if (name === "maybeSingle") return async () => result;
        return () => builder;
      },
    },
  );
  return builder;
}

/** A session of the given role, or no session. */
function signedInAs(role: RoleKey | null) {
  const row = { full_name: "Test User", phone: null, is_active: true, deleted_at: null };
  vi.mocked(createClient).mockResolvedValue({
    auth: {
      getUser: async () =>
        role
          ? { data: { user: { id: "user-1" } }, error: null }
          : { data: { user: null }, error: new AuthSessionMissingError() },
    },
    // The profile of the session; every list a page reads is empty.
    from: (table: string) => (table === "profiles" ? query(row) : query([])),
    rpc: async () => ({ data: role ? ROLE_PERMISSIONS[role] : [], error: null }),
  } as never);
}

const PAGES: [string, () => Promise<unknown>, RoleKey[]][] = [
  ["/admin", AdminPage, ["super_admin", "admin"]],
  [
    "/admin/requests",
    () => RequestsPage({ searchParams: Promise.resolve({}) }),
    ["super_admin", "admin"],
  ],
  ["/tech", TechPage, ["technician"]],
  ["/reports", () => ReportsPage({ searchParams: Promise.resolve({}) }), ["super_admin", "admin"]],
];

describe.each(PAGES)("%s", (_path, page, allowed) => {
  test("sends an anonymous visitor to /login", async () => {
    signedInAs(null);
    await expect(page()).rejects.toMatchObject({
      digest: expect.stringContaining("NEXT_REDIRECT;replace;/login;"),
    });
  });

  test.each(ROLE_KEYS)("%s", async (role) => {
    signedInAs(role);
    if (allowed.includes(role)) await expect(page()).resolves.toBeTruthy();
    else await expect(page()).rejects.toMatchObject({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
  });
});

// The ticket pages read by id; the guard must come before that.
describe.each([
  ["/admin/requests/[id]", RequestPage, "super_admin" as const, "technician" as const],
  ["/tech/[id]", TechTicketPage, "technician" as const, "admin" as const],
])("%s", (_path, page, allowed, refused) => {
  const open = () => page({ params: Promise.resolve({ id: "not-an-id" }) });

  test("sends an anonymous visitor to /login", async () => {
    signedInAs(null);
    await expect(open()).rejects.toMatchObject({
      digest: expect.stringContaining("NEXT_REDIRECT;replace;/login;"),
    });
  });

  test.each([allowed, refused])("%s gets 404 for a bad id", async (role) => {
    signedInAs(role);
    await expect(open()).rejects.toMatchObject({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
  });
});
