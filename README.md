# QR Servis

Soyuducunun üzərindəki QR kod vasitəsilə servis müraciəti açmaq və idarə etmək üçün veb sistem.
Plan: [docs/MVP.md](docs/MVP.md), [docs/FULL.md](docs/FULL.md).

## Lokal işə salmaq

Lazımdır: Node 24, pnpm, Docker və ya Podman.

```bash
pnpm install
```

Docker-ə icazə yoxdursa, `pnpm db:*` əmrləri avtomatik Podman işlədir (`scripts/supabase.sh`).

```bash
pnpm db:start
```

`.env.example` faylını `.env.local` adı ilə köçürün və açarları `pnpm db:status` nəticəsindən yazın.

```bash
pnpm dev
```

## İlk super admin

Seed istifadə olunmayan bazada (bulud) bir dəfə işə salın. Parolu sahib özü yazır:

```bash
pnpm create-super-admin
```

## Yoxlamalar

| Əmr | Nə edir |
|---|---|
| `pnpm test` | Vahid testlər |
| `pnpm test:rbac` | İcazə və RLS testləri (lokal Supabase işləməlidir; öz test məlumatını yaradıb silir) |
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
4. `.env.local`-ı buludun açarları ilə doldurub `pnpm create-super-admin` işə salın.
5. `owner_companies` cədvəlində "Sahib şirkət" adını həqiqi adla əvəz edin.
6. Vercel Firewall-da **bütün `POST` sorğuları** üçün IP üzrə say limiti qoyun (yalnız `/login` yolu kifayət deyil: giriş əməliyyatını başqa ünvana da göndərmək olar). Giriş sorğuları Supabase-ə serverin IP-sindən gedir, ona görə Supabase-in IP limiti hamı üçün ortaqdır.
