# QR Servis

Soyuducunun üzərindəki QR kod vasitəsilə servis müraciəti açmaq və idarə etmək üçün veb sistem.
Plan: [docs/MVP.md](docs/MVP.md), [docs/FULL.md](docs/FULL.md).

## Lokal işə salmaq

Lazımdır: Node 24, pnpm, Docker və ya Podman.

```bash
pnpm install
```

Podman işlədilirsə (hər yeni terminalda):

```bash
systemctl --user start podman.socket && export DOCKER_HOST=unix:///run/user/$(id -u)/podman/podman.sock
```

```bash
pnpm db:start
```

`.env.example` faylını `.env.local` adı ilə köçürün və açarları `pnpm exec supabase status -o env` nəticəsindən yazın.

```bash
pnpm dev
```

## Yoxlamalar

| Əmr | Nə edir |
|---|---|
| `pnpm test` | Vahid testlər |
| `pnpm test:rbac` | İcazə və RLS testləri (lokal Supabase işləməlidir, nümunə məlumatı yenidən yaradır) |
| `pnpm typecheck`, `pnpm lint`, `pnpm build` | Tiplər, kod qaydaları, yığım |

## Qovluqlar

| Qovluq | Nə var |
|---|---|
| `app/` | Səhifələr (App Router) |
| `lib/` | Server məntiqi, tiplər, mətn lüğəti (`lib/i18n/az.ts`) |
| `supabase/` | Miqrasiyalar, nümunə məlumat, lokal konfiqurasiya |
| `tests/` | `unit/`, `rbac/`, `e2e/` |

## Vercel və Supabase buludu

1. Supabase layihəsi yaradın, miqrasiyaları tətbiq edin: `pnpm exec supabase link`, sonra `pnpm exec supabase db push`.
2. Supabase panelində **yeni istifadəçi qeydiyyatını söndürün** (Authentication → Sign In / Providers → Allow new users to sign up). Hesabları yalnız admin yaradır.
3. Vercel layihəsində `.env.example`-dakı üç dəyişəni əlavə edin.
