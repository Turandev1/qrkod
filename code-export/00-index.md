# Kod ixracı: səhifə üzrə

Hər kod faylı yalnız bir yerdə tam verilib. Bir neçə səhifənin istifadə etdiyi kod `01-ortaq.md` faylındadır, səhifə faylları ona istinad edir.

Daxil edilməyib: `pnpm-lock.yaml`, `README.md`, `AGENTS.md`, `docs/`, `assets/`.

## [01-ortaq.md](01-ortaq.md) — Ortaq kod: bir neçə səhifənin istifadə etdiyi fayllar

- `app/admin/customers/matches.ts`
- `app/error.tsx`
- `app/globals.css`
- `app/layout.tsx`
- `components/action-form.tsx`
- `components/nav-link.tsx`
- `components/panel-shell.tsx`
- `components/sidebar-menu.tsx`
- `components/ticket-files.tsx`
- `lib/admin/sections.ts`
- `lib/auth/actions.ts`
- `lib/auth/identifier.ts`
- `lib/auth/load-user.ts`
- `lib/auth/session.ts`
- `lib/auth/types.ts`
- `lib/env.ts`
- `lib/forms.ts`
- `lib/i18n/az-tech.ts`
- `lib/i18n/az-tickets.ts`
- `lib/i18n/az.ts`
- `lib/rbac/permissions.ts`
- `lib/supabase/admin.ts`
- `lib/supabase/cookies.ts`
- `lib/supabase/select-all.ts`
- `lib/supabase/server.ts`
- `lib/tickets/actions.ts`
- `lib/tickets/file-rules.ts`
- `lib/tickets/perform.ts`
- `lib/tickets/status.ts`
- `proxy.ts`
- `tests/unit/auth-pages.test.ts`
- `tests/unit/auth-proxy.test.ts`
- `tests/unit/identifier.test.ts`
- `tests/unit/smoke.test.ts`
- `tests/unit/ticket-status.test.ts`

## [02-landing-login.md](02-landing-login.md) — Landing və login

- `app/(auth)/login/actions.ts`
- `app/(auth)/login/auth.module.css`
- `app/(auth)/login/login-form.tsx`
- `app/(auth)/login/page.tsx`
- `app/home.module.css`
- `app/page.tsx`
- `lib/auth/home.ts`
- `tests/unit/auth.test.ts`

## [03-muraciet.md](03-muraciet.md) — QR skan ediləndə açılan müraciət səhifəsi

- `app/s/[token]/actions.ts`
- `app/s/[token]/not-found.tsx`
- `app/s/[token]/page.tsx`
- `app/s/[token]/request-form.tsx`
- `app/s/qr-token.ts`
- `app/s/request.module.css`
- `lib/i18n/az-request.ts`
- `lib/tickets/create.ts`
- `lib/uploads/prepare.ts`
- `lib/uploads/send.ts`
- `tests/unit/request-action.test.ts`
- `tests/unit/request-page.test.ts`
- `tests/unit/request-uploads.test.ts`

## [04-admin.md](04-admin.md) — Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar

- `app/admin/customers/[id]/page.tsx`
- `app/admin/customers/actions.ts`
- `app/admin/customers/customer-fields.tsx`
- `app/admin/customers/new/page.tsx`
- `app/admin/customers/page.tsx`
- `app/admin/equipment/[id]/page.tsx`
- `app/admin/equipment/actions.ts`
- `app/admin/equipment/equipment-fields.tsx`
- `app/admin/equipment/new/page.tsx`
- `app/admin/equipment/page.tsx`
- `app/admin/layout.tsx`
- `app/admin/page.tsx`
- `app/admin/users/[id]/page.tsx`
- `app/admin/users/account.ts`
- `app/admin/users/actions.ts`
- `app/admin/users/new/page.tsx`
- `app/admin/users/page.tsx`
- `app/reports/layout.tsx`
- `app/reports/page.tsx`
- `components/empty-state.tsx`
- `components/page-header.tsx`
- `components/section-placeholder.tsx`
- `lib/i18n/az-directory.ts`
- `lib/i18n/az-users.ts`
- `tests/unit/directory.test.ts`
- `tests/unit/users.test.ts`

## [05-qr.md](05-qr.md) — Admin: QR kodlar və çap

- `app/admin/qr/page.tsx`
- `app/admin/qr/print-button.tsx`
- `app/admin/qr/qr.module.css`
- `app/admin/qr/share-buttons.tsx`
- `lib/i18n/az-qr.ts`
- `lib/qr/select.ts`
- `lib/qr/svg.ts`
- `lib/qr/url.ts`
- `tests/unit/qr-page.test.ts`
- `tests/unit/qr.test.ts`

## [06-dispetcer.md](06-dispetcer.md) — Dispetçer paneli

- `app/dispatch/[id]/history.ts`
- `app/dispatch/[id]/page.tsx`
- `app/dispatch/[id]/ticket-action.tsx`
- `app/dispatch/dispatch.module.css`
- `app/dispatch/filters.ts`
- `app/dispatch/layout.tsx`
- `app/dispatch/page.tsx`
- `lib/i18n/az-dispatch.ts`
- `lib/tickets/technicians.ts`
- `tests/unit/dispatch.test.ts`

## [07-texnik.md](07-texnik.md) — Texnik paneli

- `app/tech/[id]/page.tsx`
- `app/tech/helpers.ts`
- `app/tech/layout.tsx`
- `app/tech/page.tsx`
- `app/tech/tech.module.css`
- `tests/unit/tech.test.ts`

## [08-verilenler-bazasi.md](08-verilenler-bazasi.md) — Verilənlər bazası: miqrasiyalar, seed, tiplər, RLS testləri

- `lib/supabase/database.types.ts`
- `supabase/config.jsonc`
- `supabase/migrations/20261204000001_schema.sql`
- `supabase/migrations/20261204000002_access.sql`
- `supabase/migrations/20261204000003_user_management.sql`
- `supabase/migrations/20261204000004_archive_rules.sql`
- `supabase/migrations/20261204000005_role_ceiling.sql`
- `supabase/migrations/20261204000006_tickets.sql`
- `supabase/migrations/20261204000007_ticket_history.sql`
- `supabase/seed.sql`
- `tests/rbac/env.ts`
- `tests/rbac/fixtures.ts`
- `tests/rbac/rbac.test.ts`
- `tests/rbac/suites/access.ts`
- `tests/rbac/suites/functions.ts`
- `tests/rbac/suites/management.ts`
- `tests/rbac/suites/reads.ts`
- `tests/rbac/suites/tickets.ts`
- `tests/rbac/suites/workflow.ts`
- `tests/rbac/suites/writes.ts`

## [09-konfiqurasiya.md](09-konfiqurasiya.md) — Konfiqurasiya və skriptlər

- `.env.example`
- `eslint.config.mjs`
- `next.config.ts`
- `package.json`
- `pnpm-workspace.yaml`
- `scripts/create-super-admin.mjs`
- `scripts/podman/docker`
- `scripts/supabase.sh`
- `tests/empty.ts`
- `tsconfig.json`
- `vitest.config.mts`
