import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/status-badge";
import { TicketFiles } from "@/components/ticket-files";
import { requirePermission } from "@/lib/auth/session";
import { telegramBotToken } from "@/lib/env";
import { isUuid } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azRequests } from "@/lib/i18n/az/requests";
import { azTickets, formatDateTime } from "@/lib/i18n/az/tickets";
import { mapUrl, telHref } from "@/lib/links";
import { ticketNotifications } from "@/lib/notifications/history";
import { storeMessage, whatsappUrl } from "@/lib/notifications/whatsapp";
import { selectAll } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import { availableActions, type TicketAction } from "@/lib/tickets/status";
import { listAssignableTechnicians } from "@/lib/tickets/technicians";
import { needsReassign } from "../filters";
import { STEPS, stepOf } from "../progress";
import styles from "../requests.module.css";
import { describeEvent } from "./history";
import { TicketActionForm } from "./ticket-action";

const text = azRequests;

/** The action that moves the request on; the rest are folded away. */
const MAIN_ACTIONS: readonly TicketAction[] = ["accept", "close"];

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("tickets.view");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: ticket, error } = await supabase
    .from("tickets")
    // One literal: the result's type is read from it.
    .select(
      "id, number, status, fault_type, description, contact_phone, work_done, technician_id, created_at, accepted_at, assigned_at, completed_at, closed_at, cancelled_at, customers(name, address, lat, lng), equipment(code, model), technician:profiles!technician_id(full_name, phone)",
    )
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error("Could not read the ticket", { cause: error });
  if (!ticket) notFound();

  const [events, technicians, notifications] = await Promise.all([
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
    ticketNotifications(ticket.id),
  ]);

  const { customers: store, equipment, technician } = ticket;
  const seen = { status: ticket.status, technicianId: ticket.technician_id };
  const actions = availableActions(seen, user);
  // Choosing the first technician moves the request on; changing one does not.
  const isMain = (action: TicketAction) =>
    MAIN_ACTIONS.includes(action) || (action === "assign" && ticket.status === "accepted");
  const mainActions = actions.filter(isMain);
  const otherActions = actions.filter((action) => !isMain(action));
  const stranded = needsReassign(ticket, technicians);
  const step = stepOf(ticket.status);
  const message = storeMessage({
    status: ticket.status,
    number: ticket.number,
    code: equipment?.code ?? "",
  });
  const times = [
    [azTickets.openedAt, ticket.created_at],
    [text.acceptedAt, ticket.accepted_at],
    [text.assignedAt, ticket.assigned_at],
    [text.completedAt, ticket.completed_at],
    [text.closedAt, ticket.closed_at],
    [text.cancelledAt, ticket.cancelled_at],
  ] as const;

  const actionForm = (action: TicketAction) => (
    <TicketActionForm
      key={action}
      ticketId={ticket.id}
      action={action}
      seen={seen}
      technicians={technicians}
    />
  );

  return (
    <>
      <div className="page-head">
        <h1>
          {text.ticket} {azTickets.number}
          {ticket.number} <StatusBadge status={ticket.status} />
        </h1>
        <Link href="/admin/requests">{az.common.back}</Link>
      </div>

      {stranded && (
        <p className="error" role="alert">
          {text.unavailableWarning}
        </p>
      )}

      {step < 0 ? (
        <p className="error">{text.cancelledNotice}</p>
      ) : (
        <ol className={styles.steps} aria-label={text.progress}>
          {STEPS.map((s, i) => {
            // A closed request has nothing left to do: its last step is done too.
            const done = i < step || ticket.status === "closed";
            return (
              <li
                key={s}
                data-state={done ? "done" : i === step ? "current" : "todo"}
                aria-current={i === step ? "step" : undefined}
              >
                <span className={styles.dot} aria-hidden="true">
                  {done ? "✓" : i + 1}
                </span>
                {text.steps[s]}
              </li>
            );
          })}
        </ol>
      )}

      <div className={styles.layout}>
        <div className={styles.main}>
          <section className={styles.panel}>
            <h2>{text.information}</h2>
            <dl className={styles.details}>
              <dt>{azTickets.store}</dt>
              <dd>{store?.name ?? "—"}</dd>
              <dt>{azTickets.address}</dt>
              <dd>
                {store ? (
                  <a href={mapUrl(store)} target="_blank" rel="noreferrer">
                    {store.address}
                  </a>
                ) : (
                  "—"
                )}
              </dd>
              <dt>{azTickets.equipment}</dt>
              <dd>{equipment?.code ?? "—"}</dd>
              <dt>{text.model}</dt>
              <dd>{equipment?.model ?? "—"}</dd>
              <dt>{azTickets.fault}</dt>
              <dd>{azTickets.faults[ticket.fault_type]}</dd>
              <dt>{azTickets.description}</dt>
              <dd className={styles.text}>{ticket.description ?? "—"}</dd>
              <dt>{azTickets.contactPhone}</dt>
              <dd>
                <a href={telHref(ticket.contact_phone)}>{ticket.contact_phone}</a>
              </dd>
              <dt>{azTickets.technician}</dt>
              <dd>
                {technician?.full_name ?? "—"}
                {technician?.phone && (
                  <>
                    {" · "}
                    <a href={telHref(technician.phone)}>{technician.phone}</a>
                  </>
                )}
              </dd>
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
          </section>

          <section className={styles.panel}>
            <h2>{azTickets.files}</h2>
            <TicketFiles ticketId={ticket.id} />
          </section>

          <section className={styles.panel}>
            <h2>{text.history}</h2>
            <ol className={styles.history}>
              {events.map((e) => (
                <li key={e.id} data-status={e.new_status ?? undefined}>
                  <strong>
                    {describeEvent(e)}
                    {e.assigned && `: ${e.assigned.full_name}`}
                  </strong>
                  <div className="muted">
                    {formatDateTime(e.created_at)} ·{" "}
                    {e.actor_id ? e.actor?.full_name : text.publicForm}
                  </div>
                  {e.note && <div className={styles.text}>{e.note}</div>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className={styles.side}>
          <section
            id="actions"
            className={`${styles.panel} ${styles.next}`}
            data-status={ticket.status}
          >
            <h2>{text.nextStep}</h2>
            <p className="muted">{text.hints[ticket.status]}</p>
            {mainActions.length > 0 && (
              <div className={styles.stack}>{mainActions.map(actionForm)}</div>
            )}
            {otherActions.length > 0 && (
              // Open when it is the only way forward: a technician has to be replaced.
              <details className={styles.more} open={stranded}>
                <summary>{text.otherActions}</summary>
                <div className={styles.stack}>{otherActions.map(actionForm)}</div>
              </details>
            )}
          </section>

          <section className={styles.panel}>
            <h2>{text.whatsapp.title}</h2>
            {message ? (
              <>
                <p className={styles.preview}>{message}</p>
                <a
                  className={`button ${styles.whatsapp}`}
                  href={whatsappUrl(ticket.contact_phone, message)}
                  target="_blank"
                  rel="noreferrer"
                >
                  {text.whatsapp.send}
                </a>
                <p className="muted">{text.whatsapp.hint}</p>
              </>
            ) : (
              <>
                <p className="muted">{text.whatsapp.noMessage}</p>
                <a
                  className={`button secondary ${styles.whatsapp}`}
                  href={whatsappUrl(ticket.contact_phone)}
                  target="_blank"
                  rel="noreferrer"
                >
                  {text.whatsapp.open}
                </a>
              </>
            )}
          </section>

          <section className={styles.panel}>
            <h2>{text.telegram.title}</h2>
            {!telegramBotToken() && <p className="muted">{text.telegram.off}</p>}
            {notifications.length === 0 ? (
              <p className="muted">{text.telegram.none}</p>
            ) : (
              <ul className={styles.messages}>
                {notifications.map((n) => (
                  <li key={n.id}>
                    <span>{text.telegram.events[n.event] ?? n.event}</span>
                    <strong
                      className={
                        n.status === "sent"
                          ? styles.sent
                          : n.status === "failed"
                            ? styles.failed
                            : "muted"
                      }
                    >
                      {text.telegram.statuses[n.status]}
                    </strong>
                    {n.notConnected && (
                      <span className={styles.failed}>{text.telegram.notConnected}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
