// Text of the public request page (/s/<qr_token>).
import type { RequestError } from "@/lib/tickets/create";
import type { FileProblem } from "@/lib/uploads/prepare";
import { MAX_FILES, MAX_VIDEO_BYTES } from "@/lib/tickets/file-rules";
import { az } from "./az";
import { azTickets } from "./az-tickets";

const videoMb = MAX_VIDEO_BYTES / 1024 / 1024;

const errors: Record<RequestError, string> = {
  fault_type: "Nasazlıq növünü seçin.",
  phone: az.common.invalidPhone,
  description: "Təsvir çox uzundur.",
  files: "Fayllar qəbul edilmədi. Onları silib yenidən əlavə edin.",
  not_found: "Bu QR kod artıq aktiv deyil.",
  already_open: "Bu soyuducu üçün artıq açıq müraciət var. Yenisini göndərməyə ehtiyac yoxdur.",
  rate_limit: "Çox sayda cəhd edildi. Təxminən bir saatdan sonra yenidən cəhd edin.",
  failed: "Müraciəti göndərmək olmadı. İnterneti yoxlayıb yenidən cəhd edin.",
};

const fileProblems: Record<FileProblem, string> = {
  type: "bu fayl növü qəbul edilmir. Foto və ya video (MP4, MOV, WEBM) seçin.",
  unreadable: "faylı oxumaq olmadı. Başqa fayl seçin.",
  too_large: `fayl çox böyükdür. Video ən çox ${videoMb} MB ola bilər.`,
};

export const azRequest = {
  description: `Təsvir ${az.common.optional}`,
  files: `Foto və video ${az.common.optional}`,
  filesHint: `Ən çox ${MAX_FILES} fayl. Video ən çox ${videoMb} MB.`,
  tooMany: `Ən çox ${MAX_FILES} fayl əlavə etmək olar.`,
  preparing: "Fayllar hazırlanır…",
  remove: "Sil",
  maybeReceived:
    "Bu soyuducu üçün açıq müraciət var. Ehtimal ki, əvvəlki cəhdiniz çatıb, amma foto və videolar yüklənməmiş ola bilər.",
  submit: "Müraciəti göndər",
  sending: "Göndərilir…",
  sent: "Müraciətiniz göndərildi",
  number: "Müraciət nömrəsi:",
  copy: "Kopyala",
  copied: "Kopyalandı",
  faultRequired: `${azTickets.fault} — seçim tələb olunur`,
  phoneRequired: `${azTickets.contactPhone} — tələb olunur`,
  uploading: "Fayllar yüklənir:",
  keepOpen: "Səhifəni bağlamayın.",
  uploadFailed: "Müraciət qeydə alınıb, amma bu fayllar yüklənmədi:",
  retry: "Faylları yenidən göndər",
  unattached: "Müraciət qeydə alınıb, amma bu faylları əlavə etmək mümkün olmadı:",
  errors,
  fileProblems,
} as const;
