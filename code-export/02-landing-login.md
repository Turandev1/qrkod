# Landing və login

## İstinadlar (kod burada təkrarlanmır)

Bu fayldakı kodun birbaşa və ya dolayı istifadə etdiyi, başqa faylda yerləşən kod:

- [01-ortaq.md](01-ortaq.md): `lib/auth/actions.ts`, `lib/auth/identifier.ts`, `lib/auth/load-user.ts`, `lib/auth/session.ts`, `lib/auth/types.ts`, `lib/env.ts`, `lib/i18n/az.ts`, `lib/rbac/permissions.ts`, `lib/supabase/cookies.ts`, `lib/supabase/server.ts`
- [08-verilenler-bazasi.md](08-verilenler-bazasi.md): `lib/supabase/database.types.ts`

## `app/(auth)/login/actions.ts`

```ts
"use server";

import { redirect } from "next/navigation";
import { homePathFor } from "@/lib/auth/home";
import { loginEmail } from "@/lib/auth/identifier";
import { loadCurrentUser } from "@/lib/auth/load-user";
import type { CurrentUser } from "@/lib/auth/types";
import { az } from "@/lib/i18n/az";
import { createClient } from "@/lib/supabase/server";

export interface LoginState {
  error?: string;
  /** Echoed back so the field is not emptied after a failed attempt. */
  identifier?: string;
}

export async function signIn(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const identifier = String(formData.get("identifier") ?? "");
  const password = String(formData.get("password") ?? "");
  const fail = (error: string): LoginState => ({ error, identifier });

  const email = loginEmail(identifier);
  if (!email || !password) return fail(az.auth.invalid);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    // Every rejection of the credentials reads the same: no account enumeration.
    const { status } = error;
    if (status && status >= 400 && status < 500 && status !== 429) return fail(az.auth.invalid);
    console.error("Sign-in failed:", error.status, error.code, error.message);
    return fail(az.auth.unavailable);
  }

  let user: CurrentUser | null;
  try {
    user = await loadCurrentUser(supabase);
  } catch (cause) {
    console.error("Sign-in failed:", cause);
    await supabase.auth.signOut({ scope: "local" });
    return fail(az.auth.unavailable);
  }
  if (!user) {
    await supabase.auth.signOut({ scope: "local" });
    return fail(az.auth.inactive);
  }

  redirect(homePathFor(user));
}
```

## `app/(auth)/login/auth.module.css`

```css
/* ============================================================
   Login — mərkəzlənmiş, brendli, kart görünüşlü
   ============================================================ */

/* Kartı ekranda mərkəzlə (mobil klaviaturalar üçün svh). */
main.page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100svh;
  padding-block: var(--space-6, 1.5rem);
}

.card {
  width: 100%;
  max-width: 22rem;
  display: flex;
  flex-direction: column;
  gap: var(--space-5, 1.25rem);
}

/* Brend linki — kartın üstündə, kartdan kənar. */
.brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2, 0.5rem);
  align-self: flex-start;
  color: var(--text-secondary);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-decoration: none;
  text-transform: uppercase;
  border-radius: 6px;
}
.brand:hover { color: var(--text); }
.brand:focus-visible { outline: 2px solid var(--accent, #2563eb); outline-offset: 3px; }

.brandMark {
  display: inline-grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 6px;
  background: var(--accent, #2563eb);
  color: var(--accent-contrast);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0;
}

.title {
  margin: 0;
  font-size: clamp(1.375rem, 1.2rem + 0.6vw, 1.625rem);
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--text);
}

/* Formanın özü kart səthidir. */
.formCard {
  display: flex;
  flex-direction: column;
  gap: var(--space-4, 1rem);
  padding: var(--space-6, 1.5rem);
  background: var(--surface, #ffffff);
  border: 1px solid var(--border, #e2e8f0);
  border-radius: var(--radius-md, 10px);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04),
    0 12px 28px -14px rgba(15, 23, 42, 0.18);
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1, 0.375rem);
}

.field label {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text);
}

/* Xəta bloku — kartın daxilində, təmiz və oxunaqlı. */
.error {
  margin: 0;
  padding: var(--space-2, 0.5rem) var(--space-3, 0.75rem);
  font-size: 0.8125rem;
  line-height: 1.45;
  color: var(--danger);
  background: var(--danger-soft);
  border: 1px solid var(--danger-border);
  border-radius: var(--radius-sm, 6px);
  outline: none;
}
.error:focus-visible {
  box-shadow: 0 0 0 3px rgba(185, 28, 28, 0.18);
}

.submit {
  width: 100%;
  margin-top: var(--space-1, 0.25rem);
}
.submit[disabled] {
  opacity: 0.7;
  cursor: progress;
}

@media (prefers-reduced-motion: reduce) {
  .formCard { transition: none; }
}
```

## `app/(auth)/login/login-form.tsx`

```tsx
"use client";

import { useActionState, useEffect, useRef } from "react";
import { az } from "@/lib/i18n/az";
import { signIn, type LoginState } from "./actions";
import styles from "./auth.module.css";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(
    signIn,
    {}
  );
  const errorRef = useRef<HTMLParagraphElement>(null);

  // Xəta görünəndə ekran oxuyucusu və klaviatura üçün fokus xəta üzərinə.
  useEffect(() => {
    if (state.error) errorRef.current?.focus();
  }, [state.error]);

  const invalid = state.error ? true : undefined;
  const describedBy = state.error ? "login-error" : undefined;

  return (
    <form className={`form ${styles.formCard}`} action={action}>
      <div className={styles.field}>
        <label htmlFor="identifier">{az.auth.identifier}</label>
        <input
          id="identifier"
          name="identifier"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          defaultValue={state.identifier}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          disabled={pending}
          required
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="password">{az.auth.password}</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={invalid}
          aria-describedby={describedBy}
          disabled={pending}
          required
        />
      </div>

      {state.error && (
        <p
          id="login-error"
          ref={errorRef}
          className={styles.error}
          role="alert"
          tabIndex={-1}
        >
          {state.error}
        </p>
      )}

      <button
        type="submit"
        className={styles.submit}
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? az.auth.pending : az.auth.submit}
      </button>
    </form>
  );
}
```

## `app/(auth)/login/page.tsx`

```tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { homePathFor } from "@/lib/auth/home";
import { getCurrentUser } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { LoginForm } from "./login-form";
import styles from "./auth.module.css";

export default async function LoginPage() {
  // Yalnız aktiv istifadəçi yönləndirilir — deaktiv istifadəçi köhnə
  // cookie ilə dövrə vura bilməz.
  const user = await getCurrentUser();
  if (user) redirect(homePathFor(user));

  return (
    <main className={`page ${styles.page}`}>
      <div className={styles.card}>
        <Link href="/" className={styles.brand} aria-label={az.appName}>
          <span className={styles.brandMark} aria-hidden="true">
            {az.appName.charAt(0)}
          </span>
          {az.appName}
        </Link>

        <h1 className={styles.title}>{az.auth.title}</h1>

        <LoginForm />
      </div>
    </main>
  );
}
```

## `app/home.module.css`

```css
/* The landing card: name, one line about the system and the way in. */
.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-8) var(--space-6);
  text-align: center;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
}

.brandMark {
  display: inline-grid;
  place-items: center;
  width: 3rem;
  height: 3rem;
  border-radius: var(--radius-md);
  background: var(--accent);
  color: var(--accent-contrast);
  font-size: 1.375rem;
  font-weight: 700;
}

.title,
.lede {
  margin: 0;
}

.lede {
  color: var(--text-secondary);
}

.actions,
.actions form,
.actions > a,
.actions button {
  width: 100%;
}
```

## `app/page.tsx`

```tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth/actions";
import { homePathFor } from "@/lib/auth/home";
import { getCurrentUser } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import styles from "./home.module.css";

export default async function HomePage() {
  const user = await getCurrentUser();
  const home = user && homePathFor(user);
  if (home && home !== "/") redirect(home);

  return (
    <main className="page page-center">
      <section className={styles.hero}>
        <span className={styles.brandMark} aria-hidden="true">
          {az.appName.charAt(0)}
        </span>
        <h1 className={styles.title}>{az.appName}</h1>
        <p className={styles.lede}>{az.home.intro}</p>

        <div className={styles.actions}>
          {user ? (
            // Daxil olub, amma açacaq bölmə yoxdur → çıxış.
            <form action={signOut}>
              <button type="submit" className="secondary">
                {az.auth.signOut}
              </button>
            </form>
          ) : (
            <Link href="/login" className="button">
              {az.home.login}
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}
```

## `lib/auth/home.ts`

```ts
import type { CurrentUser } from "./types";

/** The first page a signed-in user lands on, by permission. */
export function homePathFor({ permissions }: Pick<CurrentUser, "permissions">): string {
  if (permissions.has("users.view")) return "/admin";
  if (permissions.has("tickets.view")) return "/dispatch";
  if (permissions.has("tickets.work")) return "/tech";
  return "/";
}
```

## `tests/unit/auth.test.ts`

```ts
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
```
