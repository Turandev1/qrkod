// The channel side of notifications (docs/MVP.md section 7):
//   ticket change -> outbox -> sender -> channel adapter

/** The events written to the outbox (supabase/migrations). */
export type NotificationEvent = "ticket.created" | "ticket.assigned";

/** outbox.payload */
export interface OutboxPayload {
  ticket_id: string;
  /** Only for "ticket.assigned". */
  technician_id?: string;
}

/** One event, already worded for the person. */
export interface Notification {
  event: NotificationEvent;
  ticketId: string;
  text: string;
}

export interface Recipient {
  chatId: string;
}

export type SendResult =
  | { ok: true }
  /** retry: false when sending again cannot help (wrong chat, bot blocked). */
  | { ok: false; error: string; retry: boolean; retryAfterSeconds?: number };

export interface ChannelAdapter {
  send(notification: Notification, recipient: Recipient): Promise<SendResult>;
}
