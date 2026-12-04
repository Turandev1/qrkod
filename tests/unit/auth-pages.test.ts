// Fails if a section page loses its guard or gets the wrong permission.
import { AuthSessionMissingError } from "@supabase/supabase-js";
import { describe, expect, test, vi } from "vitest";
import AdminPage from "@/app/admin/page";
import DispatchPage from "@/app/dispatch/page";
import ReportsPage from "@/app/reports/page";
import TechPage from "@/app/tech/page";
import { ROLE_KEYS, ROLE_PERMISSIONS, type RoleKey } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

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
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row, error: null }) }) }),
    }),
    rpc: async () => ({ data: role ? ROLE_PERMISSIONS[role] : [], error: null }),
  } as never);
}

const PAGES: [string, () => Promise<unknown>, RoleKey[]][] = [
  ["/admin", AdminPage, ["super_admin", "admin"]],
  ["/dispatch", DispatchPage, ["super_admin", "admin", "dispatcher"]],
  ["/tech", TechPage, ["technician"]],
  ["/reports", ReportsPage, ["super_admin", "admin"]],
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
