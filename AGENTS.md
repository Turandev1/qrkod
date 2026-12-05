<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# QR Servis: layihə qaydaları

Soyuducudakı QR kodla servis müraciəti açan və idarə edən sistem (Next.js App Router, Supabase). Əhatə və qərarlar: [docs/MVP.md](docs/MVP.md), sonrakı mərhələlər: [docs/FULL.md](docs/FULL.md). `assets/designs/` UI dizaynı deyil, prosesi izah edən şəkillərdir.

Bu bölmə yeni kod üçün qaydadır. Struktur və ya qayda dəyişəndə bu faylı da yeniləyin.

## Struktur

```
app/                 səhifələr və yalnız həmin səhifəyə aid kod
  (auth)/login/
  admin/{requests,users,customers,equipment,qr}/
  tech/  reports/
  s/[token]/         QR ilə açılan, girişsiz müraciət səhifəsi
  api/               xarici çağırışlar (Telegram webhook, bildiriş təkrarı)
components/          bir neçə bölmənin işlətdiyi UI
lib/                 ortaq məntiq
  auth/  rbac/  supabase/  tickets/  qr/  uploads/  notifications/  reports/
  i18n/az/           bütün istifadəçi mətnləri: index.ts (ortaq) və bölmə faylları
  navigation.ts      panel menyusu
  search.ts  links.ts  forms.ts  env.ts
styles/              qlobal stillərin hissələri (app/globals.css birləşdirir)
supabase/            miqrasiyalar, seed, lokal konfiqurasiya
tests/unit/          vahid testlər
tests/rbac/          icazə və RLS testləri (lokal Supabase)
scripts/             köməkçi skriptlər
```

## Yeni kod hara yazılır

| Nə | Yer |
|---|---|
| Səhifə | `app/<bölmə>/page.tsx` |
| Formanın server əməliyyatı | həmin bölmənin `actions.ts` faylı |
| Yalnız bir bölmənin komponenti, CSS-i, köməkçisi | həmin bölmənin qovluğu |
| Ortaq UI: iki və daha çox bölmənin işlətdiyi və ya ümumi blok (boş siyahı, səhifə başlığı) | `components/` |
| Ortaq məntiq və tiplər, səhifədən asılı olmayan sahə məntiqi (bir istifadəçisi olsa da) | `lib/` |
| Sifariş qaydaları (status, əməliyyat, yaratma) | `lib/tickets/` |
| Bildiriş (outbox, kanal adapteri) | `lib/notifications/` |
| Yeni sahə | `lib/<sahə>/` |

- Bir bölmə başqa bölmənin qovluğundan import etmir. Lazımdırsa, kodu `lib/` və ya `components/`-ə köçürün.
- `lib/` və `components/` heç vaxt `app/`-dən import etmir.
- Qovluqdan kənar import `@/...` ilə, bölmə daxilində nisbi yolla.
- "utils" kimi ümumi fayl açmayın: fayl adı işini bildirsin.

## Təhlükəsizlik

- Qorunan hər səhifə və server əməliyyatı icazəni özü yoxlayır: `requirePermission("resurs.əməl")` (sifariş əməliyyatlarında `lib/tickets/perform.ts`). `layout.tsx`, `proxy.ts` və gizlədilən düymə qoruma sayılmır.
- Rolun adını yox, icazəni yoxlayın.
- Server əməliyyatına gələn hər şeyə (`bind` edilən arqumentlər də) etibar etməyin: `field()`, `isUuid()`, `normalizePhone()`.
- Əsas klient `lib/supabase/server.ts`-dəki `createClient()`-dir (RLS işləyir). `createAdminClient()` RLS-i keçir: yalnız serverdə, icazə yoxlanandan sonra və ya açıq müraciət səhifəsində.
- `app/s/[token]/` girişsizdir: gələn hər şeyi yoxlayın və limitləyin, lazım olandan artıq məlumat göstərməyin.
- Açarlar yalnız `.env.local` və Vercel parametrlərindədir. Yeni mühit dəyişəni `.env.example` və `lib/env.ts`-ə əlavə olunur.

## Baza

- Tətbiq edilmiş miqrasiyanı dəyişməyin, yenisini yazın: `supabase/migrations/YYYYMMDDNNNNNN_ad.sql`.
- Hər yeni cədvəldə RLS açılır. Susmaya görə `authenticated` heç nə edə bilmir: siyasət və `grant` yalnız istifadəçi sessiyasından işlənməli olan cədvəl, sütun və funksiya üçün yazılır.
- Yalnız serverin işlətdiyi cədvəl və funksiyaya siyasət və `grant` verilmir (nümunə: `outbox`, `rate_limits`, `create_ticket`).
- İstifadəçinin dəyişə bildiyi və `deleted_at` olan yeni cədvələ `guard_archive` triggeri qoşulur, yoxsa redaktə icazəsi ilə arxivləmək mümkün olar.
- Sxem dəyişəndən sonra `pnpm db:reset` (lokal məlumatı silir), sonra `pnpm db:types`. `database.types.ts` əllə yazılmır.
- Yeni icazə üç yerə əlavə olunur: `lib/rbac/permissions.ts`, yeni miqrasiya, `tests/rbac/`.
- Biznes qeydləri silinmir, arxivlənir (`deleted_at`). Aktiv siyahı sorğularında `.is("deleted_at", null)`.
- Uzun siyahılar `selectAll()` ilə oxunur: API 1000 sətirdən artığını səssizcə kəsir.
- Heç bir sətrə uyğun gəlməyən `update` xəta vermir: sətrin varlığı əvvəlcədən yoxlanmayıbsa, `.select("id")` ilə nəticəni yoxlayın.
- Sifariş yalnız `lib/tickets/` vasitəsilə dəyişir, keçid qaydaları yalnız `lib/tickets/status.ts`-dədir. Hər dəyişiklik tarixçəyə düşməlidir.

## Formalar və server əməliyyatları

Nümunə: `app/admin/customers/actions.ts`.

1. İcazəni yoxla.
2. Girişi yoxla.
3. Bazaya yaz.
4. Xətanı `console.error` ilə jurnala yaz, istifadəçiyə lüğətdən mətn qaytar (`FormState`).
5. `revalidatePath`, lazımdırsa `redirect`.

Panel formalarında `components/action-form.tsx` işlədin: xəta olanda yazılanlar itmir.

## UI və mətnlər

- İstifadəçiyə görünən mətn komponentin içinə yazılmır: ortaq mətn `lib/i18n/az/index.ts` (`@/lib/i18n/az`), bölmə mətni `lib/i18n/az/<bölmə>.ts`. Dəyər sözlərin arasına düşən cümlə lüğətdə funksiya olur. Rus dili üçün yanında `ru/` açılacaq.
- `console` və `throw` mesajları proqramçı üçündür: ingiliscə yazılır, lüğətə düşmür.
- Tarix `formatDateTime()` ilə göstərilir (şirkətin saat qurşağı).
- Ortaq stillər `styles/`-dədir, rəng və ölçü dəyişənləri `styles/tokens.css`-də. Səhifəyə aid stillər səhifənin yanındakı `*.module.css`-də.
- `app/globals.css`-də yalnız `@import` sətirləri olur. Sıra vacibdir: sonrakı fayl əvvəlkini üstələyir, `responsive.css` və `print.css` sonda qalır.
- Mətn, fon və haşiyə rəngini birbaşa yazmayın, dəyişən işlədin: tünd rejim var. İstisna: kölgə, örtük, rəngli fon üzərində ağ mətn, çap və QR (qəsdən ağ-qara).
- Texnik və müraciət səhifələri əvvəlcə telefon üçün hazırlanır.

## İş qaydası

- Başlamazdan əvvəl planın aid bölməsini oxuyun. Tələb aydın deyilsə, soruşun.
- Yalnız tapşırığa aid kodu dəyişin. "Gələcək üçün" abstraksiya və parametr əlavə etməyin.
- Yeni davranışa `tests/unit/` testi, icazə və ya RLS dəyişikliyinə `tests/rbac/` testi yazın.
- Bitirməzdən əvvəl: `pnpm typecheck`, `pnpm lint`, `pnpm test`. Baza dəyişibsə `pnpm test:rbac`, fayl köçürülübsə və ya marşrut dəyişibsə `pnpm build`.
- Agent `pnpm dev` və ya `pnpm start`-ı soruşmadan işə salmır.
- Bir commit bir məntiqi dəyişiklikdir. Fayl köçürməsi davranış dəyişikliyi ilə qarışdırılmır.
