import { AuthApiError, AuthRetryableFetchError, AuthSessionMissingError } from "@supabase/supabase-js";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { signIn } from "@/app/(auth)/login/actions";
import { requirePermission, requireUser } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

/** The parts of the user client that login and session reading call. */
function fakeSupabase({
  signInError = null as unknown,
  authError = null as unknown,
  profile = {} as Record<string, unknown> | null,
  profileError = null as unknown,
  permissions = [] as string[],
  permissionsError = null as unknown,
} = {}) {
  const row = profile && {
    full_name: "Test User",
    phone: null,
    is_active: true,
    deleted_at: null,
    ...profile,
  };
  return {
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: authError ? null : { id: "user-1" } },
        error: authError,
      })),
      signInWithPassword: vi.fn(async () => ({ error: signInError })),
      signOut: vi.fn(async () => ({ error: null })),
    },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: row, error: profileError }) }),
      }),
    }),
    rpc: async () => ({ data: permissions, error: permissionsError }),
  };
}

function use(options: Parameters<typeof fakeSupabase>[0]) {
  const client = fakeSupabase(options);
  vi.mocked(createClient).mockResolvedValue(client as never);
  return client;
}

function submit(identifier: string, password = "some-password") {
  const form = new FormData();
  form.set("identifier", identifier);
  form.set("password", password);
  return signIn({}, form);
}

const TO_LOGIN = { digest: expect.stringContaining("NEXT_REDIRECT;replace;/login;") };
const NOT_FOUND = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };

beforeEach(() => {
  vi.mocked(createClient).mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("requireUser", () => {
  test("returns the active user with the permissions from the database", async () => {
    use({ permissions: ["tickets.view"] });
    const user = await requireUser();
    expect(user).toMatchObject({ id: "user-1", fullName: "Test User", phone: null });
    expect([...user.permissions]).toEqual(["tickets.view"]);
  });

  test.each([
    ["there is no session", { authError: new AuthSessionMissingError() }],
    ["the session was revoked", { authError: new AuthApiError("gone", 403, "session_not_found") }],
    ["there is no profile", { profile: null }],
    ["the user is deactivated", { profile: { is_active: false } }],
    ["the user is archived", { profile: { deleted_at: "2026-01-01T00:00:00Z" } }],
  ])("redirects to /login when %s", async (_, options) => {
    use({ permissions: ["tickets.view"], ...options });
    await expect(requireUser()).rejects.toMatchObject(TO_LOGIN);
  });

  test.each([
    ["the Auth server is unreachable", { authError: new AuthRetryableFetchError("fetch failed", 0) }],
    ["the Auth server fails", { authError: new AuthRetryableFetchError("bad gateway", 502) }],
    ["the Auth server rate limits", { authError: new AuthApiError("slow down", 429, undefined) }],
    ["the profile query fails", { profileError: { message: "db down" } }],
    ["the permission query fails", { permissionsError: { message: "db down" } }],
  ])("throws, rather than log out or let in, when %s", async (_, options) => {
    use({ permissions: ["tickets.view"], ...options });
    const error = await requireUser().then(
      () => expect.fail("must not resolve"),
      (e: { digest?: string }) => e,
    );
    expect(error.digest).toBeUndefined();
  });
});

describe("requirePermission", () => {
  test("passes with the permission", async () => {
    use({ permissions: ["users.view"] });
    await expect(requirePermission("users.view")).resolves.toMatchObject({ id: "user-1" });
  });

  test("is a 404 without it", async () => {
    use({ permissions: ["tickets.work"] });
    await expect(requirePermission("users.view")).rejects.toMatchObject(NOT_FOUND);
  });
});

describe("signIn", () => {
  test("signs a phone number in by its internal address and redirects home", async () => {
    const client = use({ permissions: ["tickets.work"] });
    await expect(submit("050 000 00 01")).rejects.toMatchObject({
      digest: expect.stringContaining(";/tech;"),
    });
    expect(client.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "994500000001@phone.qrservis.local",
      password: "some-password",
    });
  });

  test.each([
    [["users.view", "tickets.view"], "/admin"],
    [["tickets.view"], "/admin/requests"],
  ])("sends a user with %o to %s", async (permissions, home) => {
    use({ permissions });
    await expect(submit("a@b.az")).rejects.toMatchObject({
      digest: expect.stringContaining(`;${home};`),
    });
  });

  test.each([
    ["an unusable identifier", "hello", "x"],
    ["an empty password", "a@b.az", ""],
  ])("gives the generic message for %s without asking the server", async (_, identifier, password) => {
    await expect(submit(identifier, password)).resolves.toEqual({
      error: az.auth.invalid,
      identifier,
    });
    expect(createClient).not.toHaveBeenCalled();
  });

  test.each(["invalid_credentials", "user_banned", "email_not_confirmed"])(
    "gives the same generic message for %s",
    async (code) => {
      use({ signInError: new AuthApiError("no", 400, code) });
      await expect(submit("a@b.az")).resolves.toMatchObject({ error: az.auth.invalid });
    },
  );

  test.each([
    ["rate limit", new AuthApiError("slow down", 429, "over_request_rate_limit")],
    ["outage", new AuthRetryableFetchError("fetch failed", 0)],
  ])("does not call a %s a wrong password", async (_, signInError) => {
    use({ signInError });
    await expect(submit("a@b.az")).resolves.toMatchObject({ error: az.auth.unavailable });
  });

  test.each([{ is_active: false }, { deleted_at: "2026-01-01T00:00:00Z" }])(
    "signs a switched-off account out again (%o)",
    async (profile) => {
      const client = use({ profile });
      await expect(submit("a@b.az")).resolves.toMatchObject({ error: az.auth.inactive });
      expect(client.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
    },
  );

  test("does not keep a session it could not check", async () => {
    const client = use({ profileError: { message: "db down" } });
    await expect(submit("a@b.az")).resolves.toMatchObject({ error: az.auth.unavailable });
    expect(client.auth.signOut).toHaveBeenCalled();
  });
});
