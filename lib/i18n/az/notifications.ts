// Text of the Telegram messages and of connecting a technician to the bot. The labels and
// fault names inside a message are in tickets.ts.
export const azNotifications = {
  created: (number: number) => `Yeni müraciət: № ${number}`,
  assigned: (number: number) => `Sizə müraciət təyin edildi: № ${number}`,
  line: (label: string, value: string) => `${label}: ${value}`,
  open: (url: string) => `Müraciəti aç: ${url}`,
  connected: "Telegram qoşuldu. Sizə təyin edilən müraciətlər bu söhbətə gələcək.",
  invalidLink:
    "Link etibarsızdır və ya vaxtı keçib. Saytdakı texnik səhifəsində qoşulma düyməsini yenidən basın.",
  card: {
    title: "Telegram bildirişləri",
    connected: "Qoşulub",
    notConnected: "Qoşulmayıb",
    connectedHint: "Təyin edilən müraciətlər Telegrama gəlir.",
    hint: "Düyməni basın, Telegramda Start seçin, sonra bu səhifəni yeniləyin.",
    connect: "Telegramı qoş",
    reconnect: "Yenidən qoş",
  },
} as const;
