import Link from "next/link";
import { notFound } from "next/navigation";
import { TicketFiles } from "@/components/ticket-files";
import { requirePermission } from "@/lib/auth/session";
import { isUuid } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azRequests } from "@/lib/i18n/az/requests";
import { azTickets, formatDateTime } from "@/lib/i18n/az/tickets";
import { selectAll } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import { availableActions } from "@/lib/tickets/status";
import { listAssignableTechnicians } from "@/lib/tickets/technicians";
import styles from "../requests.module.css";
import { needsReassign } from "../filters";
import { describeEvent } from "./history";
import { TicketActionForm } from "./ticket-action";

const text = azRequests;

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("tickets.view");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: ticket, error } = await supabase
    .from("tickets")
    // One literal: the result's type is read from it.
    .select(
      "id, number, status, fault_type, description, contact_phone, work_done, technician_id, created_at, accepted_at, assigned_at, completed_at, closed_at, cancelled_at, customers(name, address), equipment(code, model), technician:profiles!technician_id(full_name)",
    )
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error("Could not read the ticket", { cause: error });
  if (!ticket) notFound();

  const [events, technicians] = await Promise.all([
    selectAll((from, to) =>
      supabase
        .from("ticket_events")
        .select(
          "id, event, old_status, new_status, note, created_at, actor_id, actor:profiles!actor_id(full_name), assigned:profiles!technician_id(full_name)",
        )
        .eq("ticket_id", ticket.id)
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    listAssignableTechnicians(),
  ]);

  const seen = { status: ticket.status, technicianId: ticket.technician_id };
  const times = [
    [azTickets.openedAt, ticket.created_at],
    [text.acceptedAt, ticket.accepted_at],
    [text.assignedAt, ticket.assigned_at],
    [text.completedAt, ticket.completed_at],
    [text.closedAt, ticket.closed_at],
    [text.cancelledAt, ticket.cancelled_at],
  ] as const;

  return (
    <>
      <div className="page-head">
        <h1>
          {text.ticket} {azTickets.number}
          {ticket.number} <span className="badge">{azTickets.statuses[ticket.status]}</span>
        </h1>
        <Link href="/admin/requests">{az.common.back}</Link>
      </div>

      {needsReassign(ticket, technicians) && (
        <p className="error" role="alert">
          {text.unavailableWarning}
        </p>
      )}

      <dl className={styles.details}>
        <dt>{azTickets.store}</dt>
        <dd>{ticket.customers?.name ?? "—"}</dd>
        <dt>{azTickets.address}</dt>
        <dd>{ticket.customers?.address ?? "—"}</dd>
        <dt>{azTickets.equipment}</dt>
        <dd>{ticket.equipment?.code ?? "—"}</dd>
        <dt>{text.model}</dt>
        <dd>{ticket.equipment?.model ?? "—"}</dd>
        <dt>{azTickets.fault}</dt>
        <dd>{azTickets.faults[ticket.fault_type]}</dd>
        <dt>{azTickets.description}</dt>
        <dd className={styles.text}>{ticket.description ?? "—"}</dd>
        <dt>{azTickets.contactPhone}</dt>
        <dd>
          <a href={`tel:${ticket.contact_phone}`}>{ticket.contact_phone}</a>
        </dd>
        <dt>{azTickets.technician}</dt>
        <dd>{ticket.technician?.full_name ?? "—"}</dd>
        <dt>{azTickets.workDone}</dt>
        <dd className={styles.text}>{ticket.work_done ?? "—"}</dd>
        {times.map(
          ([label, value]) =>
            value && [
              <dt key={`dt:${label}`}>{label}</dt>,
              <dd key={`dd:${label}`}>{formatDateTime(value)}</dd>,
            ],
        )}
      </dl>

      <h2>{azTickets.files}</h2>
      <TicketFiles ticketId={ticket.id} />

      <h2>{az.common.actions}</h2>
      <div className="card-grid">
        {availableActions(seen, user).map((action) => (
          <div className="card" key={action}>
            <TicketActionForm
              ticketId={ticket.id}
              action={action}
              seen={seen}
              technicians={technicians}
            />
          </div>
        ))}
      </div>

      <h2>{text.history}</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{text.time}</th>
              <th>{text.what}</th>
              <th>{text.who}</th>
              <th>{azTickets.note}</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id}>
                <td className={styles.nowrap}>{formatDateTime(e.created_at)}</td>
                <td>
                  {describeEvent(e)}
                  {e.assigned && `: ${e.assigned.full_name}`}
                </td>
                <td>{e.actor_id ? e.actor?.full_name : text.publicForm}</td>
                <td className={styles.text}>{e.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
