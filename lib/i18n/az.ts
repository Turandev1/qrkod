// All user-facing text lives here (Russian is added in the full version).
export const az = {
  appName: "QR Servis",
  home: {
    intro: "Soyuducu servis müraciətlərinin idarə sistemi.",
    login: "Daxil ol",
  },
  auth: {
    title: "Daxil ol",
    identifier: "Telefon və ya e-poçt",
    password: "Parol",
    submit: "Daxil ol",
    pending: "Yoxlanılır…",
    invalid: "Telefon, e-poçt və ya parol yanlışdır.",
    inactive: "Hesabınız deaktiv edilib. Adminlə əlaqə saxlayın.",
    unavailable: "Daxil olmaq mümkün olmadı. Bir az sonra yenidən cəhd edin.",
    signOut: "Çıxış",
  },
  error: {
    title: "Xəta baş verdi",
    retry: "Yenidən cəhd et",
  },
  sections: {
    admin: "Admin paneli",
    dispatch: "Dispetçer paneli",
    tech: "Texnik səhifəsi",
    reports: "Hesabatlar",
    comingSoon: "Bu bölmə növbəti mərhələdə hazırlanacaq.",
  },
} as const;
