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

## QR kodlar və telefonda yoxlama

QR kodda `APP_URL`-dan başlayan ünvan olur. **Çap etməzdən əvvəl daimi domeni seçin:** domen dəyişsə, stikerlər işləməz.

Telefonda lokal yoxlamaq üçün telefon və kompüter eyni şəbəkədə olmalıdır. `.env.local`-da `APP_URL=http://<kompüterin-IP-si>:3000` yazın, sonra:

```bash
pnpm build
```

```bash
pnpm start
```

`pnpm dev` ilə də olar: telefona yalnız `APP_URL`-dakı ünvana icazə verilir.

Kompüterdə `http://localhost:3000` ünvanından daxil olun (IP ünvanı ilə giriş http-də işləmir), **QR çapı** bölməsində mağazanı seçib **QR kod yarat** düyməsini basın və telefonla skan edin (ekrandan da olar). Telefon açmasa, kompüterin firewall-unda 3000 portunu yoxlayın.

Yalnız etibarlı şəbəkədə edin: server bu halda şəbəkəyə açıqdır, nümunə hesabların parolu isə repozitoriyadadır.

## Müraciətin tam dövrünü yoxlamaq

Kompüterdə (lokal hesablar `supabase/seed.sql`-in başındadır):

1. Müraciət formasını açın: `http://localhost:3000/s/<qr_token>`. Açıq sifarişi olmayan soyuducuların linkləri:

   ```bash
   pnpm exec sh scripts/supabase.sh db query "select e.code, 'http://localhost:3000/s/' || e.qr_token as url from public.equipment e where e.deleted_at is null and not exists (select 1 from public.tickets t where t.equipment_id = e.id and t.status not in ('closed','cancelled') and t.deleted_at is null) order by e.code"
   ```

2. Dispetçer hesabı ilə `/admin/requests`: sifarişi qəbul edin və texnik təyin edin.
3. Texnik hesabı ilə (başqa brauzerdə və ya gizli pəncərədə) `/tech`: Yola çıxdım → Təmirə başladım → İşi bitirdim.
4. Dispetçer sifarişi bağlayır.

Telefondan **foto ilə** müraciət üçün fayl birbaşa Supabase-ə yüklənir, ona görə `APP_URL` ilə yanaşı `.env.local`-da `NEXT_PUBLIC_SUPABASE_URL=http://<kompüterin-IP-si>:54321` də yazılmalıdır (sonra yenidən `pnpm build`; 54321 portu da açıq olmalıdır). Yoxlamadan sonra `127.0.0.1`-ə qaytarın: `pnpm test:rbac` yalnız lokal ünvanla işləyir.

## Yoxlamalar

| Əmr | Nə edir |
|---|---|
| `pnpm test` | Vahid testlər |
| `pnpm test:rbac` | İcazə və RLS testləri (lokal Supabase işləməlidir; öz test məlumatını yaradıb silir) |
| `pnpm typecheck`, `pnpm lint`, `pnpm build` | Tiplər, kod qaydaları, yığım |

## Qovluqlar

| Qovluq | Nə var |
|---|---|
| `app/` | Səhifələr (App Router) və yalnız onlara aid kod |
| `components/` | Ortaq UI |
| `lib/` | Ortaq məntiq, tiplər, mətn lüğəti (`lib/i18n/az/`) |
| `styles/` | Qlobal stillər |
| `supabase/` | Miqrasiyalar, nümunə məlumat, lokal konfiqurasiya |
| `tests/` | `unit/`, `rbac/` (`e2e/` planda) |

Kod yazmazdan əvvəl struktur və layihə qaydalarını oxuyun: [AGENTS.md](AGENTS.md).

## Vercel və Supabase buludu

1. Supabase layihəsi yaradın, miqrasiyaları tətbiq edin: `pnpm exec supabase link`, sonra `pnpm exec supabase db push`.
2. Supabase panelində **yeni istifadəçi qeydiyyatını söndürün** (Authentication → Sign In / Providers → Allow new users to sign up). Hesabları yalnız admin yaradır.
3. Vercel layihəsində `.env.example`-dakı dəyişənləri əlavə edin. `APP_URL` QR kodlara yazılan daimi domendir.
4. `.env.local`-ı buludun açarları ilə doldurub `pnpm create-super-admin` işə salın.
5. `owner_companies` cədvəlində "Sahib şirkət" adını həqiqi adla əvəz edin.
6. Supabase panelində Storage-ın fayl ölçüsü limiti 50 MB-dan az olmamalıdır (`ticket-files` bağlı bucket-i miqrasiya yaradır).
7. Vercel Firewall-da **bütün `POST` sorğuları** üçün IP üzrə say limiti qoyun (yalnız `/login` yolu kifayət deyil: giriş əməliyyatını başqa ünvana da göndərmək olar). Giriş sorğuları Supabase-ə serverin IP-sindən gedir, ona görə Supabase-in IP limiti hamı üçün ortaqdır.
