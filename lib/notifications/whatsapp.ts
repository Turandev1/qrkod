// WhatsApp without its API: a wa.me link that opens a chat with the text already written.
// The person sends it; nothing is sent by the system.
import { azWhatsapp } from "@/lib/i18n/az/whatsapp";
import type { TicketStatus } from "@/lib/tickets/status";

/** `phone` in international form ("+994501234567"). */
export function whatsappUrl(phone: string, text?: string): string {
  const url = `https://wa.me/${phone.replace(/\D/g, "")}`;
  return text ? `${url}?text=${encodeURIComponent(text)}` : url;
}

/** What to tell the store at this stage; null when there is nothing to tell. */
export function storeMessage(ticket: {
  status: TicketStatus;
  number: number;
  code: string;
}): string | null {
  const { status, number, code } = ticket;
  const message = {
    new: null,
    accepted: azWhatsapp.accepted,
    assigned: azWhatsapp.assigned,
    on_the_way: azWhatsapp.onTheWay,
    in_repair: null,
    waiting_parts: null,
    awaiting_confirmation: azWhatsapp.done,
    closed: azWhatsapp.done,
    cancelled: null,
  }[status];
  return message ? message(number, code) : null;
}
