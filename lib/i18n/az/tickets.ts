// Text shared by every page that shows tickets.
import type { FaultType, TicketAction, TicketStatus } from "@/lib/tickets/status";

const statuses: Record<TicketStatus, string> = {
  new: "Yeni",
  accepted: "Qəbul edildi",
  assigned: "Texnik təyin edildi",
  on_the_way: "Yolda",
  in_repair: "Təmirdə",
  waiting_parts: "Hissə gözləyir",
  awaiting_confirmation: "Təsdiq gözləyir",
  closed: "Bağlandı",
  cancelled: "Ləğv edildi",
};

const faults: Record<FaultType, string> = {
  not_cooling: "Soyutmur",
  compressor: "Kompressor işləmir",
  lighting: "İşıqlandırma işləmir",
  door: "Qapı problemi",
  leaking: "Su axıdır",
  other: "Digər",
};

/** Button labels. */
const actions: Record<TicketAction, string> = {
  accept: "Qəbul et",
  assign: "Texnikə göndər",
  depart: "Yola çıxdım",
  start_repair: "Təmirə başladım",
  wait_parts: "Hissə gözləyirəm",
  resume: "Təmirə davam edirəm",
  finish: "İşi bitirdim",
  close: "Müraciəti bağla",
  cancel: "Müraciəti ləğv et",
  note: "Qeyd əlavə et",
};

export const azTickets = {
  statuses,
  faults,
  actions,
  number: "№",
  status: "Status",
  fault: "Nasazlıq",
  description: "Təsvir",
  contactPhone: "Əlaqə telefonu",
  store: "Mağaza",
  address: "Ünvan",
  equipment: "Soyuducu",
  technician: "Texnik",
  workDone: "Görülən iş",
  reason: "Ləğv səbəbi",
  note: "Qeyd",
  openedAt: "Açılıb",
  files: "Foto və video",
  openVideo: "Videonu aç",
  noFiles: "Fayl əlavə edilməyib.",
  fileMissing: "Fayl yüklənməyib.",
  errors: {
    stale: "Müraciət artıq dəyişib. Səhifəni yeniləyib yenidən cəhd edin.",
    notAllowedNow: "Müraciətin indiki statusunda bu əməliyyat mümkün deyil.",
    technicianRequired: "Texniki seçin.",
    sameTechnician: "Müraciət artıq bu texnikə təyin edilib.",
    technicianUnavailable: "Bu texnikə müraciət vermək olmur (deaktivdir və ya texnik deyil).",
    tooLong: "Mətn çox uzundur.",
    required: {
      work_done: "Görülən işi yazın.",
      reason: "Ləğv səbəbini yazın.",
      note: "Qeydi yazın.",
    },
  },
} as const;

const dateTime = new Intl.DateTimeFormat("az-AZ", {
  timeZone: "Asia/Baku",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** A database timestamp in the company's time zone. */
export const formatDateTime = (value: string) => dateTime.format(new Date(value));
