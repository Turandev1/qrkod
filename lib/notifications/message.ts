// The wording of one ticket notification.
import { azNotifications } from "@/lib/i18n/az/notifications";
import { azTickets } from "@/lib/i18n/az/tickets";
import type { FaultType } from "@/lib/tickets/status";
import type { NotificationEvent } from "./adapter";

/** Telegram refuses messages over 4096 characters. */
const MAX_DESCRIPTION = 500;

export interface MessageTicket {
  number: number;
  fault_type: FaultType;
  description: string | null;
  contact_phone: string;
  customers: { name: string; address: string };
  equipment: { code: string; model: string | null };
}

/** By characters, not UTF-16 units: an emoji is not cut in half. */
function truncate(text: string): string {
  const characters = Array.from(text);
  return characters.length > MAX_DESCRIPTION
    ? `${characters.slice(0, MAX_DESCRIPTION).join("")}…`
    : text;
}

export function ticketMessage(
  event: NotificationEvent,
  ticket: MessageTicket,
  url?: string,
): string {
  const { line } = azNotifications;
  const { customers: store, equipment } = ticket;
  const heading = event === "ticket.created" ? azNotifications.created : azNotifications.assigned;
  return [
    heading(ticket.number),
    line(azTickets.store, store.name),
    line(azTickets.address, store.address),
    line(azTickets.equipment, [equipment.code, equipment.model].filter(Boolean).join(", ")),
    line(azTickets.fault, azTickets.faults[ticket.fault_type]),
    ticket.description && line(azTickets.description, truncate(ticket.description)),
    line(azTickets.contactPhone, ticket.contact_phone),
    url && azNotifications.open(url),
  ]
    .filter(Boolean)
    .join("\n");
}
