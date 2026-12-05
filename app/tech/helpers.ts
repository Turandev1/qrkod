import type { CurrentUser } from "@/lib/auth/types";
import {
  availableActions,
  TICKET_ACTIONS,
  type TicketAction,
  type TicketState,
} from "@/lib/tickets/status";

/** The steps of the assigned technician; other actions the user may have belong to dispatch. */
export const technicianActions = (ticket: TicketState, user: CurrentUser): TicketAction[] =>
  availableActions(ticket, user).filter((action) => "ownOnly" in TICKET_ACTIONS[action]);

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** A map search for the store's coordinates, or for its address when it has none. */
export function mapUrl(store: { address: string; lat: number | null; lng: number | null }) {
  const place =
    store.lat !== null && store.lng !== null ? `${store.lat},${store.lng}` : store.address;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
}
