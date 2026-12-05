// Text of the reports page. Statuses and faults are in tickets.ts.
import type { BucketUnit, Stage } from "@/lib/reports/calculate";
import type { Preset } from "@/lib/reports/filters";

const periods: Record<Preset, string> = {
  "7d": "7 gün",
  "30d": "30 gün",
  "90d": "90 gün",
  "12m": "12 ay",
  all: "Hamısı",
};

const stages: Record<Stage, string> = {
  accept: "Açılışdan qəbula",
  assign: "Qəbuldan təyinata",
  work: "Təyinatdan işin bitməsinə",
  close: "İşin bitməsindən bağlanmaya",
};

const units: Record<BucketUnit, string> = {
  day: "Günlər üzrə",
  week: "Həftələr üzrə",
  month: "Aylar üzrə",
};

const months = [
  "yan",
  "fev",
  "mar",
  "apr",
  "may",
  "iyn",
  "iyl",
  "avq",
  "sen",
  "okt",
  "noy",
  "dek",
];

const MINUTE = 60_000;

/** "45 dəq", "5 saat 20 dəq", "2 gün 4 saat". */
function duration(ms: number): string {
  const minutes = Math.round(ms / MINUTE);
  if (minutes < 1) return "1 dəq-dən az";
  if (minutes < 60) return `${minutes} dəq`;
  if (minutes < 24 * 60) {
    const rest = minutes % 60;
    return rest ? `${Math.floor(minutes / 60)} saat ${rest} dəq` : `${minutes / 60} saat`;
  }
  const hours = Math.round(minutes / 60);
  const rest = hours % 24;
  const days = Math.floor(hours / 24);
  return rest ? `${days} gün ${rest} saat` : `${days} gün`;
}

/** A calendar day ("2026-12-05") written the way dates are shown elsewhere. */
const day = (value: string) => value.split("-").reverse().join(".");

export const azReports = {
  duration,
  day,
  /** A short name of a trend column. */
  bucket: (from: string, unit: BucketUnit) => {
    const [year, month, date] = from.split("-");
    return unit === "month"
      ? `${months[Number(month) - 1]} ${year.slice(2)}`
      : `${date}.${month}`;
  },
  periods,
  periodLabel: "Dövr",
  allTime: "Bütün dövr",
  range: (from: string, to: string) => {
    if (!from && !to) return "Bütün dövr";
    if (!from) return `${day(to)} tarixinədək`;
    return from === to ? day(from) : `${day(from)} – ${day(to)}`;
  },
  allStores: "Bütün mağazalar",
  allTechnicians: "Bütün texniklər",
  allFaults: "Bütün nasazlıqlar",
  selectedStore: "Seçilmiş mağaza",
  selectedTechnician: "Seçilmiş texnik",
  from: "Tarixdən",
  to: "Tarixədək",
  apply: "Göstər",
  reset: "Filtrləri sıfırla",
  requestsList: "Müraciətlər siyahısı",
  noListLink:
    "Müraciətlər siyahısı nasazlıq növünə görə süzülmür, ona görə rəqəmlərdən siyahıya keçid yoxdur.",
  cohort: "Yalnız seçilmiş dövrdə açılan müraciətlər sayılır, statusları isə hazırkı vəziyyətdir.",
  generatedAt: (time: string) => `Hesabat vaxtı: ${time}`,
  unknown: "—",

  summary: "Əsas göstəricilər",
  total: "Cəmi müraciət",
  open: "Hələ açıq",
  closed: "Bağlanıb",
  cancelled: "Ləğv edilib",
  closeTime: "Orta bağlanma müddəti",
  acceptTime: "Orta qəbul müddəti",
  ofTotal: (percent: number) => `Ümumi saydakı payı: ${percent}%`,
  noData: "Hələ məlumat yoxdur",
  comparedWith: (range: string) => `Dəyişiklik əvvəlki dövrlə müqayisədədir: ${range}.`,
  noComparison: "Bu dövr üçün əvvəlki dövrlə müqayisə yoxdur.",
  noPrevious: "Əvvəlki dövrdə məlumat yoxdur",
  unchanged: "Dəyişməyib",
  more: (count: number) => `${count} çox`,
  fewer: (count: number) => `${count} az`,
  longer: (ms: number) => `${duration(ms)} uzun`,
  shorter: (ms: number) => `${duration(ms)} qısa`,

  journey: "Müraciətin yolu",
  journeyIntro: (count: number) =>
    `Bağlanmış ${count} müraciət üzrə hər mərhələnin orta müddəti.`,
  journeyTotal: "Açılışdan bağlanmaya",
  stages,
  longestStage: "Ən uzun mərhələ",
  ofTime: (percent: number) => `vaxtın ${percent}%`,
  journeyEmpty: "Bu seçimdə bağlanmış müraciət yoxdur, ona görə mərhələ müddətləri hesablanmır.",

  trend: "Müraciətlərin dinamikası",
  units,
  column: (period: string, total: number, closed: number, open: number, cancelled: number) =>
    `${period}: ${total} müraciət. Bağlanıb ${closed}, açıq ${open}, ləğv edilib ${cancelled}.`,
  seriesOpen: "Açıq",
  asTable: "Cədvəl kimi göstər",
  date: "Tarix",

  byStatus: "Statuslar üzrə",
  byFault: "Nasazlıq növü üzrə",
  faultHint: "Növün üzərinə basın: hesabat yalnız onu göstərəcək.",
  clearFault: "Bütün nasazlıqları göstər",

  byStore: "Mağazalar üzrə",
  byFridge: "Soyuducular üzrə",
  byTechnician: "Texniklər üzrə",
  requests: "Müraciət",
  cancelledShort: "Ləğv",
  avgClose: "Orta bağlanma",
  avgWork: "Orta icra",
  assigned: "Təyin edilib",
  code: "Kod",
  model: "Model",
  repeats: "Təkrar",
  lastRequest: "Son müraciət",
  repeatFlag: "Təkrar nasazlıq",
  repeatSummary: (count: number) =>
    count ? `${count} soyuducuda təkrar nasazlıq var.` : "Təkrar nasazlıq yoxdur.",
  repeatRule: (days: number) =>
    `Təkrar: eyni soyuducuya əvvəlki müraciətdən sonra ${days} gün ərzində açılan müraciət. Ləğv edilənlər sayılmır.`,
  unassigned: (count: number) => `Texnik təyin edilməmiş müraciət: ${count}.`,
  technicianNote:
    "Müraciət hazırda üzərində olduğu texnikə yazılır. İcra müddəti təyinatdan işin bitməsinədəkdir.",

  emptyTitle: "Seçimə uyğun müraciət yoxdur",
  emptyText: "Dövrü genişləndirin və ya filtrləri sıfırlayın.",
  emptyAction: "Bütün dövrü göstər",
  noTicketsTitle: "Hələ müraciət yoxdur",
  noTicketsText: "İlk müraciət QR kodla açılandan sonra rəqəmlər burada görünəcək.",

  howCounted: "Rəqəmlər necə sayılır",
  rules: [
    "Hesabata seçilmiş dövrdə açılan müraciətlər daxildir. Sonra bağlanan müraciət açıldığı dövrdə qalır.",
    "Cəmi = hələ açıq + bağlanıb + ləğv edilib. Bütün bölgülər eyni müraciətləri sayır.",
    "Arxivə göndərilmiş müraciətlər sayılmır.",
    "Orta bağlanma müddəti yalnız bağlanmış, orta qəbul müddəti isə qəbul edilmiş müraciətlərdən hesablanır.",
    "Texnik dəyişdirilibsə, təyinat vaxtı sonuncu təyinatdır.",
    "Tarixlər Bakı vaxtı ilədir.",
  ],
} as const;
