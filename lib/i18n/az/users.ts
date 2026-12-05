// Text of the admin "users" section. Shared strings are in az.common.
export const azUsers = {
  title: "İstifadəçilər",
  newTitle: "Yeni istifadəçi",
  fullName: "Ad və soyad",
  role: "Rol",
  chooseRole: "Rol seçin",
  email: "E-poçt",
  phone: "Telefon",
  loginPhone: "Telefon (giriş üçün)",
  contactPhone: "Əlaqə telefonu",
  password: "Parol",
  newPassword: "Yeni parol",
  passwordHint: "Ən azı 8 simvol.",
  byPhone: "telefonla giriş",
  byEmail: "e-poçtla giriş",
  createHint:
    "Telefonla giriş edən rol üçün telefon, e-poçtla giriş edən rol üçün e-poçt məcburidir.",
  login: "Giriş",
  status: "Status",
  active: "Aktiv",
  inactive: "Deaktiv",
  details: "Məlumatlar",
  resetTitle: "Parolu dəyiş",
  resetHint: "İstifadəçi bütün cihazlarda sistemdən çıxarılacaq və Telegramı yenidən qoşmalı olacaq.",
  resetSubmit: "Parolu dəyiş",
  deactivate: "Deaktiv et",
  deactivateConfirm: "Hesab deaktiv edilsin? İstifadəçi dərhal girişi itirəcək.",
  activate: "Aktivləşdir",

  deactivated: "Hesab deaktiv edildi.",
  activated: "Hesab aktivləşdirildi.",
  passwordChanged: "Parol dəyişdirildi.",

  nameRequired: "Ad və soyadı yazın.",
  roleRequired: "Rol seçin.",
  phoneRequired: "Bu hesab üçün telefon nömrəsi məcburidir.",
  emailInvalid: "Düzgün e-poçt ünvanı yazın.",
  emailTaken: "Bu e-poçt ilə hesab artıq var.",
  phoneTaken: "Bu telefon nömrəsi artıq başqa hesabda istifadə olunur.",
  passwordShort: "Parol ən azı 8 simvol olmalıdır.",
  passwordLong: "Parol çox uzundur (ən çox 72 bayt).",
  passwordWeak: "Parol çox zəifdir. Daha mürəkkəb parol seçin.",
  leftover:
    "Hesab yarımçıq yaradıldı və silinə bilmədi. Eyni məlumatla yenidən yaratmaq üçün sistem administratoruna müraciət edin.",
  loginPhoneFailed:
    "Giriş nömrəsini dəyişmək alınmadı, heç nə dəyişdirilmədi. Nömrə başqa hesabda istifadə oluna bilər.",
  phoneMismatch:
    "Giriş nömrəsi dəyişmədi, amma profil yeniləndi. Köhnə nömrə ilə giriş işləyir. Yenidən yadda saxlayın.",
  deactivateFailed:
    "Deaktivasiya tam başa çatmadı. Hesabın vəziyyətini yoxlayın və yenidən cəhd edin.",
  activateFailed: "Aktivləşdirmə tam başa çatmadı. Yenidən cəhd edin.",
  telegramKept:
    "Dəyişiklik saxlanıldı, amma köhnə Telegram bağlantısı ayrılmadı. Parolu yenidən dəyişin.",
  revokeFailed:
    "Parol dəyişdirildi, amma açıq sessiyalar bağlanmadı. Parolu yenidən dəyişin.",
} as const;
