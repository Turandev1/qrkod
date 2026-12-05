import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { StatusBadge } from "@/components/status-badge";
import { TicketFiles } from "@/components/ticket-files";
import { requirePermission } from "@/lib/auth/session";
import { isUuid } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azTech } from "@/lib/i18n/az/tech";
import { azTickets, formatDateTime } from "@/lib/i18n/az/tickets";
import { mapUrl, telHref } from "@/lib/links";
import { createClient } from "@/lib/supabase/server";
import { ticketAction } from "@/lib/tickets/actions";
import { MAX_TEXT } from "@/lib/tickets/perform";
import { technicianActions } from "@/lib/tickets/status";
import styles from "../tech.module.css";

export default async function TechTicketPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("tickets.work");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: ticket, error } = await supabase
    .from("tickets")
    .select(
      "number, status, technician_id, fault_type, description, contact_phone, work_done, created_at, customers(name, address, phone, lat, lng), equipment(code, model)",
    )
    .eq("id", id)
    // Someone with tickets.view could read another technician's ticket.
    .eq("technician_id", user.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error("Could not read the ticket", { cause: error });
  if (!ticket) notFound();

  const { customers: store, equipment } = ticket;
  const seen = { status: ticket.status, technicianId: ticket.technician_id };

  return (
    <div className={styles.page}>
      <Link href="/tech">{az.common.back}</Link>
      <div className={styles.head}>
        <h1>
          {azTickets.number} {ticket.number}
        </h1>
        <StatusBadge status={ticket.status} />
      </div>
      {ticket.status === "awaiting_confirmation" && (
        <p className="success">{azTech.awaitingConfirmation}</p>
      )}

      <h2>{store.name}</h2>
      <p>{store.address}</p>
      <div className={styles.stack}>
        <a className="button secondary" href={mapUrl(store)} target="_blank" rel="noreferrer">
          {azTech.map}
        </a>
        <a className="button secondary" href={telHref(ticket.contact_phone)}>
          {azTickets.contactPhone}: {ticket.contact_phone}
        </a>
        {store.phone && (
          <a className="button secondary" href={telHref(store.phone)}>
            {azTech.storePhone}: {store.phone}
          </a>
        )}
      </div>

      <h2>{azTickets.fault}</h2>
      <p>{azTickets.faults[ticket.fault_type]}</p>
      {ticket.description && <p className={styles.text}>{ticket.description}</p>}
      <p>
        {azTickets.equipment}: <strong>{equipment.code}</strong> {equipment.model}
      </p>
      <p className="muted">
        {azTickets.openedAt}: {formatDateTime(ticket.created_at)}
      </p>

      <h2>{azTickets.files}</h2>
      <TicketFiles ticketId={id} />

      {ticket.work_done && (
        <>
          <h2>{azTickets.workDone}</h2>
          <p className={styles.text}>{ticket.work_done}</p>
        </>
      )}

      <div className={styles.stack}>
        {technicianActions(seen, user).map((action) => (
          <ActionForm
            // A new form for each status, so input and messages do not carry over.
            key={`${action}:${ticket.status}`}
            action={ticketAction.bind(null, id, action, seen)}
            submitLabel={azTickets.actions[action]}
            buttonClassName={action === "wait_parts" ? "secondary" : undefined}
          >
            {action === "finish" && (
              <label>
                {azTickets.workDone}
                <textarea name="text" rows={4} maxLength={MAX_TEXT} required />
              </label>
            )}
            {action === "wait_parts" && (
              <label>
                {azTech.part} {az.common.optional}
                <input name="text" maxLength={MAX_TEXT} />
              </label>
            )}
          </ActionForm>
        ))}
      </div>
    </div>
  );
}
