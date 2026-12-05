# QR Servis Sistemi: MVP Planı

Soyuducunun üzərindəki QR kod vasitəsilə servis müraciəti açmaq və onu bağlanana qədər idarə etmək üçün veb sistem. Sayt **texniki servis şirkətinə** məxsusdur, paneli onun əməkdaşları işlədir.

Tam versiya: [FULL.md](FULL.md). Dizayn nümunələri: `assets/designs/`.

**Məqsəd:** müraciət açılır, dispetçer görüb texnik təyin edir, texnik işi bitirir, sifariş bağlanır.

> **Dəyişiklik (2026-12-05):** dispetçer rolu və ayrıca dispetçer paneli ləğv edilib. Dispetçerin işini **admin** görür: panelin **Müraciətlər** bölməsi (`/admin/requests`). Soyuducular menyuda ayrıca deyil, mağazanın içindən idarə olunur. Aşağıda "dispetçer" yazılan yerlər admini bildirir.

## 1. Qəbul edilmiş qərarlar

| Mövzu | Qərar |
|---|---|
| Hissələr | Müraciət səhifəsi, dispetçer paneli, texnik səhifəsi, hesabatlar |
| Texnologiya | Next.js (App Router, TypeScript), Supabase (Postgres, Auth, Storage) |
| Hostinq | Vercel + Supabase |
| Bildirişlər | Telegram və WhatsApp. MVP-də WhatsApp yalnız hazır mətnli link |
| Texnik təyini | Yalnız dispetçer paneli vasitəsilə |
| Hesablar | Öz-özünə qeydiyyat yoxdur, hesabı admin yaradır |
| İcazələr | RBAC. Baza və yoxlamalar MVP-də, idarəetmə paneli tam versiyada |
| Soyuducu sahibi şirkət | Hələlik bir. Baza bir neçəsinə hazır olacaq |
| Whelp | Sonradan qoşula bilər. İndidən inteqrasiya yeri saxlanılır |

## 2. Daxildir / daxil deyil

**Daxildir:**

- **Müraciət səhifəsi:** soyuducu tanınır, nasazlıq növü (Soyutmur, Kompressor işləmir, İşıqlandırma işləmir, Qapı problemi, Su axıdır, Digər), təsvir, foto/video, telefon, müraciət nömrəsi.
- **Dispetçer paneli:** siyahı, filtr (status, texnik, tarix), axtarış, detal və tarixçə, qəbul etmək, texnik təyin etmək, ləğv etmək, bağlamaq, qeyd yazmaq.
- **Texnik səhifəsi:** öz sifarişləri, ünvan və telefon, status dəyişmək, görülən işi yazmaq.
- **Admin:** istifadəçilər (admin, dispetçer, texnik), mağazalar, soyuducular, QR yaratmaq və çap etmək.
- **Sadə hesabat:** status və tarix üzrə say, mağaza və soyuducu üzrə müraciətlər, orta bağlanma vaxtı.
- **Bildiriş:** Telegram (işçilər), WhatsApp linki (mağaza).

**Daxil deyil:** icazə idarəetmə paneli, texnik kabineti, anbar, xərclər, SLA, planlı baxış, xəritə, offline, rus dili, sahib şirkət girişi, avtomatik WhatsApp.

## 3. Rollar və RBAC əsası

| Rol | Giriş | MVP-də nə edə bilir |
|---|---|---|
| Mağaza | Girişsiz (QR) | Müraciət açır |
| Super admin | Login | Hər şey. Digər adminləri yalnız o yaradır |
| Admin | Login | İstifadəçilər (texnik), mağazalar, soyuducular, QR, hesabatlar, sifarişlər |
| Texnik | Login (telefon) | Yalnız özünə təyin edilən sifarişlər |

MVP-də hər rolun icazələri hazır dəstdir. Amma kod **rolun adını yox, icazəni** yoxlayır, ona görə tam versiyada panel əlavə edəndə kod yenidən yazılmır.

- İcazə formatı: `resurs.əməl`, məsələn `tickets.view`, `tickets.assign`, `equipment.edit`, `users.delete`.
- Cədvəllər: `roles`, `permissions`, `role_permissions`, `user_permissions` (bir istifadəçiyə ayrıca icazə vermək və ya götürmək).
- Yoxlama bir yerdədir: bazada `has_permission()` funksiyası. RLS və server bunu işlədir. Düymənin gizlədilməsi təhlükəsizlik sayılmır.
- İcazə hər sorğuda bazadan oxunur, deaktiv edilən istifadəçi dərhal girişi itirir.
- Texnikin "yalnız öz sifarişi" qaydası sabitdir.
- Silmək əslində arxivləməkdir (`deleted_at`), tarixçə itmir.
- İlk super admin quraşdırma zamanı yaradılır. Parolu sahib özü təyin edir.

## 4. Sifarişin statusları

```
new → accepted → assigned → on_the_way → in_repair → awaiting_confirmation → closed
                                              ⇅
                                        waiting_parts
cancelled: bağlanmamış sifariş ləğv edilə bilər
```

| Keçid | Kim edir |
|---|---|
| Yeni → Qəbul edildi | `tickets.accept` |
| Qəbul edildi → Texnik təyin edildi | `tickets.assign` |
| Təyin edildi → Yolda → Təmirdə | Təyin edilən texnik |
| Təmirdə ⇄ Hissə gözləyir | Təyin edilən texnik |
| Təmirdə → Təsdiq gözləyir | Təyin edilən texnik (görülən iş yazılmalıdır) |
| Təsdiq gözləyir → Bağlandı | `tickets.close` |
| Ləğv edildi | `tickets.cancel` (səbəb məcburidir) |

- Dispetçer texniki dəyişə bilər (Təyin edildi, Yolda, Təmirdə, Hissə gözləyir). Sifariş yenidən "Texnik təyin edildi" olur. Texnik deaktiv ediləndə sifarişləri avtomatik dəyişmir, dispetçer yenidən təyin edir.
- Açıq sifarişi olan soyuducu arxivə göndərilmir. Başqa mağazaya köçürmək olar: sifariş açıldığı andakı mağazanı saxlayır.

Keçid qaydaları bir yerdə (serverdə) yazılır. Hər dəyişiklik `ticket_events` cədvəlinə düşür.

## 5. Baza

| Cədvəl | Əsas sahələr |
|---|---|
| `owner_companies` | ad |
| `profiles` | istifadəçi, ad, telefon, `role_id`, `telegram_chat_id`, aktivlik |
| `roles`, `permissions`, `role_permissions`, `user_permissions` | RBAC (bölmə 3) |
| `customers` | mağaza adı, ünvan, telefon, `lat`, `lng` (boş ola bilər) |
| `equipment` | kod (`AZ-000125`), `qr_token` (təsadüfi, unikal), model, seriya nömrəsi, `customer_id`, `owner_company_id` |
| `tickets` | nömrə, `equipment_id`, `customer_id` (açılan andakı mağaza), nasazlıq, təsvir, telefon, status, `technician_id`, görülən iş, `source`, `external_ref`, vaxtlar |
| `ticket_events` | `ticket_id`, hadisə, köhnə və yeni status, kim, qeyd, vaxt |
| `attachments` | `ticket_id`, fayl yolu, növ |
| `outbox` | hadisə, kanal, məzmun, status, cəhd sayı |

## 6. Təhlükəsizlik

- QR linki təsadüfi koddur (`/s/<qr_token>`).
- Açıq səhifə bazaya birbaşa müraciət etmir. `service_role` açarı yalnız serverdədir.
- Bütün cədvəllərdə Row Level Security.
- Açıq səhifədə yalnız soyuducu kodu, model və mağaza adı görünür.
- Bir soyuducu üçün eyni anda bir açıq sifariş. Formaya say limiti.
- Fayllar bağlı Storage-da. Brauzerdən imzalı linklə birbaşa yüklənir (Vercel-in sorğu həcmi məhduddur). Foto sıxılır, videoya ölçü limiti.
- Açarlar yalnız `.env.local` və Vercel parametrlərində.

## 7. Bildirişlər və Whelp üçün açıq addım

```
sifariş dəyişdi → outbox → göndərici → kanal adapteri
                                        ├─ telegram        (MVP)
                                        ├─ whatsapp_cloud  (tam)
                                        └─ whelp           (sonra)
```

| Kimə | Hadisə | MVP-də kanal |
|---|---|---|
| Dispetçer qrupu | Yeni müraciət | Telegram |
| Texnik | Sifariş təyin edildi | Telegram |
| Mağaza | Qəbul edildi, texnik yoldadır, iş bitdi | `wa.me` linki (dispetçer əllə göndərir) |

Whelp üçün MVP-də ediləcəklər:

1. Vahid hadisələr: `ticket.created`, `ticket.assigned`, `ticket.status_changed`, `ticket.closed`.
2. Vahid adapter interfeysi: `send(event, recipient)`.
3. `tickets.source` və `tickets.external_ref` sahələri.
4. Sifariş yaratma ayrıca funksiyadır, sonradan API ilə çağırıla bilər.

Whelp-in açıq API sənədi tapılmadı. API, webhook və autentifikasiya qaydasını onlardan soruşmaq lazımdır.

---

## 8. Subagentlərlə iş qaydaları

Hər mərhələdə əsas agent rəhbərlik edir, işi subagentlər görür.

1. **Əvvəl ortaq əsas.** Əsas agent paralel işdən qabaq tipləri, funksiya imzalarını və icazə adlarını yazır.
2. **Ayrı fayllar.** Paralel işləyən iki subagent eyni fayla toxunmur. Hər birinin öz qovluğu var.
3. **Ortaq fayllar** (miqrasiyalar, tiplər, `package.json`, naviqasiya) paralel mərhələdə yalnız əsas agentindir. Subagent dəyişiklik istəyirsə, hesabatında yazır.
4. **Hər tapşırıqda:** məqsəd, toxunula bilən fayllar, plandakı aid bölmə, yoxlama şərti.
5. **Hər mərhələnin sonunda:** əsas agent birləşdirir, testləri işlədir, sonra kodu yazmayan **review subagenti** yoxlayır.
6. Yoxlama keçmədən növbəti mərhələ başlamır. Hər keçən mərhələ ayrıca commit olunur.

Subagent növləri: kod yazmaq üçün `general-purpose`, yoxlama üçün `feature-dev:code-reviewer`.

## 9. MVP mərhələləri

### M0: Əsas (subagentsiz, əsas agent)

Next.js layihəsi, git, Supabase, mühit dəyişənləri, test alətləri, qovluq quruluşu, mətn lüğəti.

**Yoxlama:** layihə lokal və Vercel-də açılır, boş test işləyir.

### M1: Baza, giriş və RBAC

| Subagent | İş | Sahəsi | Sıra |
|---|---|---|---|
| S1 Baza | Miqrasiyalar, `has_permission()`, RLS, nümunə məlumat | `supabase/` | 1 |
| S2 Giriş | Login, sessiya, səhifə qorunması, deaktiv istifadəçi | `app/(auth)/`, `lib/auth/` | 2 (S1-dən sonra) |
| S3 Testlər | Hər rol üçün icazə testləri | `tests/rbac/` | 2 (S2 ilə paralel) |
| R1 Yoxlama | Təhlükəsizlik və RLS review | yalnız oxuyur | 3 |

**Yoxlama:** hər rol yalnız icazəli sətirləri görür, texnik admin səhifəsini aça bilmir.

### M2: Admin hissəsi

Əsas agent əvvəlcə panelin ümumi görünüşünü və naviqasiyanı qurur.

| Subagent | İş | Sahəsi | Sıra |
|---|---|---|---|
| S4 İstifadəçilər | Hesab yaratmaq, deaktiv etmək, rol vermək | `app/admin/users/` | paralel |
| S5 Mağaza və soyuducu | Siyahı, əlavə, redaktə, arxiv | `app/admin/customers/`, `app/admin/equipment/` | paralel |
| S6 QR | QR yaratmaq və çap vərəqi | `app/admin/qr/`, `lib/qr/` | paralel |
| R2 Yoxlama | Review | yalnız oxuyur | sonda |

**Yoxlama:** çap edilmiş QR telefonda düzgün soyuducunu açır, admin başqa admin yarada bilmir.

### M3: Sifarişin tam dövrü

Əsas agent əvvəlcə sifariş funksiyalarını və status qaydalarını (testləri ilə) yazır.

| Subagent | İş | Sahəsi | Sıra |
|---|---|---|---|
| S7 Müraciət səhifəsi | Forma, fayl yükləmə, say limiti | `app/s/`, `lib/uploads/` | paralel |
| S8 Dispetçer paneli | Siyahı, filtr, detal, əməliyyatlar | `app/dispatch/` | paralel |
| S9 Texnik səhifəsi | Mobil siyahı, status, görülən iş | `app/tech/` | paralel |
| R3 Yoxlama | Review | yalnız oxuyur | sonda |

**Yoxlama:** telefondan foto ilə müraciət açılır, təyin edilir, tamamlanır, bağlanır. İkinci açıq sifariş yaranmır. İcazəsiz status keçidi rədd edilir.

### M4: Bildiriş və hesabat

Əsas agent əvvəlcə `outbox` hadisə formatını və adapter interfeysini yazır.

| Subagent | İş | Sahəsi | Sıra |
|---|---|---|---|
| S10 Bildirişlər | Göndərici, Telegram adapteri, bota qoşulma, `wa.me` linki | `lib/notifications/`, `app/api/telegram/` | paralel |
| S11 Hesabat | Sadə hesabat səhifəsi | `app/reports/` | paralel |
| R4 Yoxlama | Review | yalnız oxuyur | sonda |

`wa.me` düyməsini dispetçer səhifəsinə əsas agent qoşur.

**Yoxlama:** yeni müraciət qrupa, təyinat texnikə çatır, xəta olanda yenidən göndərilir. Hesabat rəqəmləri nümunə məlumatla üst-üstə düşür.

### M5: Son yoxlama və pilot

| Subagent | İş | Sahəsi | Sıra |
|---|---|---|---|
| S12 Uçdan-uca test | Əsas ssenarilərin avtomatik testi | `tests/e2e/` | paralel |
| R5 Təhlükəsizlik | Açıq forma, fayllar, RLS, açarlar | yalnız oxuyur | paralel |

Düzəlişlərdən sonra əsas agent Vercel-ə yerləşdirir və bir neçə real soyuducu ilə pilot keçirilir.

**MVP hazır sayılır, əgər:** QR → müraciət → Telegram → təyinat → təmir → bağlanma zənciri real telefonda işləyirsə (mağazaya WhatsApp göndərişi əllədir).

## 10. Sizdən lazım olanlar

| Nə | Nə vaxt |
|---|---|
| Supabase və Vercel hesabı (kommersiya istifadəsi üçün Vercel-in ödənişli planı) | M0 |
| Domen. QR çap edilməzdən **əvvəl** seçilməlidir | M2 |
| Telegram bot (BotFather) və dispetçer qrupu. Hər texnik botu bir dəfə işə salmalıdır | M4 |
| Mağaza və soyuducu siyahısı (Excel olar) | M5 pilotu |
| Meta biznes təsdiqi, WhatsApp nömrəsi, mesaj şablonları. Vaxt apardığı üçün MVP zamanı başlayın | Tam versiya |
