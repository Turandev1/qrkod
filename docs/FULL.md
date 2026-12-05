# QR Servis Sistemi: Tam Versiya Planı

[MVP](MVP.md) pilotundan sonra başlanır. Mərhələlər bu ardıcıllıqla gedir, hər biri ayrıca istifadəyə verilə bilər. Subagent qaydaları MVP planının 8-ci bölməsindəki kimidir.

> MVP-dən sonrakı dəyişiklik: dispetçer rolu yoxdur, işini admin görür. Aşağıda "dispetçer" yazılan yerlər admini bildirir.

## A: Hesablar və icazələr

### Texnikin öz hesabı (kabinet)

MVP-də texnik login edib sifarişlərini görür. Tam versiyada hər texnikin şəxsi kabineti olur:

- Profil: ad, telefon, parol dəyişmək, Telegram-a qoşulma.
- Aktiv sifarişlər və öz iş tarixçəsi.
- Öz göstəriciləri: bağlanan sifariş sayı, orta icra vaxtı, orta qiymət (D mərhələsindən sonra).
- Başqa texnikin məlumatını görmür.

### Dispetçer panelinə adminlər və icazə paneli

- Super admin panelə yeni admin və dispetçer əlavə edir, deaktiv edir.
- **İcazə paneli:** hər admin üçün resurs üzrə **Bax / Yarat / Redaktə et / Sil** seçilir.

| Resurs | Bax | Yarat | Redaktə | Sil | Xüsusi |
|---|:-:|:-:|:-:|:-:|---|
| Sifarişlər | ✓ | ✓ | ✓ | ✓ | qəbul, təyin, bağlama, ləğv |
| Mağazalar | ✓ | ✓ | ✓ | ✓ | |
| Soyuducular və QR | ✓ | ✓ | ✓ | ✓ | QR çapı |
| İstifadəçilər | ✓ | ✓ | ✓ | ✓ | |
| Anbar | ✓ | ✓ | ✓ | ✓ | |
| Xərclər | ✓ | ✓ | ✓ | ✓ | |
| SLA və planlı baxış | ✓ | ✓ | ✓ | ✓ | |
| Hesabatlar | ✓ | | | | ixrac |

Cədvəl bütün tam versiyanı əhatə edir. Hər resursun sətri həmin modul hazır olanda panelə əlavə olunur.

- Hazır rol şablonları (Admin, Dispetçer) və istifadəçiyə görə fərdi dəyişiklik. Yeni rol yaratmaq mümkündür.

**Qoruma qaydaları:**

- İcazə panelini yalnız super admin idarə edir.
- Heç kim öz icazəsini dəyişə bilmir.
- Super admin silinə və məhdudlaşdırıla bilməz, ən azı biri həmişə qalır.
- Hər icazə dəyişikliyi jurnala yazılır (kim, kimə, nə, nə vaxt).
- İcazə götürüləndə dərhal qüvvəyə minir, serverdə və bazada yoxlanır.
- Silmək arxivləməkdir.

**Yoxlama:** "yalnız bax" icazəli admin redaktə və silməni nə paneldən, nə birbaşa sorğu ilə edə bilir. Texnik yalnız öz kabinetini görür.

## B: Mağaza ilə əlaqə

- Status izləmə linki (hər sifariş üçün gizli kod).
- WhatsApp Cloud API ilə avtomatik mesajlar.
- İş bitəndə linkdən təsdiq. Təsdiq gəlməsə, `tickets.close` icazəsi olan bağlayır.
- Qiymətləndirmə (1–5 və rəy).
- Rus dili.

**Yoxlama:** mağaza mesajı alır, izləyir, təsdiqləyir və qiymət verir.

## C: Sahədə iş

- Əvvəl/sonra foto.
- Ehtiyat hissə və anbar qalığı.
- Geolokasiya: çatma yeri və vaxtı (texnikin icazəsi ilə).
- Zəif internetdə işləmə (PWA): dəyişikliklər saxlanır və sonra göndərilir, təkrar qeyd yaranmır.

**Yoxlama:** offline dəyişiklik bir dəfə yazılır, anbar qalığı düzgün azalır.

## D: Dispetçer nəzarəti

- SLA: cavab və icra limitləri, gecikəndə işarə və Telegram xəbərdarlığı.
- Planlı texniki baxış: dövri cədvəl və avtomatik sifariş.
- Xəritədə açıq sifarişlər və mağazalar.
- Vaxta bağlı işlər Supabase cron ilə.

**Yoxlama:** gecikən sifariş xəbərdarlıq yaradır, planlı baxış bir dəfə yaranır.

## E: Hesabat və maliyyə

- Sahib şirkətə ayrıca giriş (yalnız baxış, yalnız öz məlumatı).
- Texnik performansı: say, orta icra vaxtı, təkrar nasazlıq, orta qiymət.
- Xərc və ödəniş uçotu: iş haqqı, hissə qiyməti, hesab üçün yekun.
- Excel və PDF ixracı, iş aktı.

**Yoxlama:** sahib şirkət başqa məlumat görmür, ixrac yekunları panellə eynidir.

## F: Whelp (ehtiyac olduqda)

- Whelp adapteri və gələn müraciətlər üçün qorunan API/webhook.

**Yoxlama:** Whelp-dən gələn müraciət `source = whelp` ilə bir dəfə yaranır.

## Əlavə baza cədvəlləri

`permission_audit`, `ratings`, `parts`, `stock_movements`, `ticket_parts`, `ticket_costs`, `maintenance_plans`, `sla_rules`.

## Sizdən lazım olanlar

| Nə | Mərhələ |
|---|---|
| Meta biznes təsdiqi, WhatsApp nömrəsi, mesaj şablonları | B |
| Hissə siyahısı | C |
| SLA müddətləri, baxış dövrləri | D |
| Qiymətlər | E |
| Whelp-in API məlumatı | F |

## Plana daxil edilməyib

- Dispetçerin telefonla gələn müraciəti əl ilə yaratması (seçilməyib). Mağazaların bir hissəsi zəng edirsə, əlavə etməyə dəyər.
- Avtomatik texnik təklifi və texnikin sifarişi özü götürməsi.
