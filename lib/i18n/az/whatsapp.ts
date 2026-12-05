// The prepared WhatsApp messages to a store. The admin sends them by hand (wa.me link).
export const azWhatsapp = {
  accepted: (number: number, code: string) =>
    `Salam! ${code} kodlu soyuducu üzrə №${number} müraciətiniz qəbul edildi. Tezliklə texnik təyin ediləcək.`,
  assigned: (number: number, code: string) =>
    `Salam! ${code} kodlu soyuducu üzrə №${number} müraciətiniz qəbul edildi və texnik təyin olundu.`,
  onTheWay: (number: number, code: string) =>
    `Salam! №${number} müraciətiniz (${code}) üzrə texnik yoldadır.`,
  done: (number: number, code: string) =>
    `Salam! №${number} müraciətiniz (${code}) üzrə iş bitdi. Soyuducunun işləməsini yoxlayın, problem qalıbsa bizə yazın.`,
} as const;
