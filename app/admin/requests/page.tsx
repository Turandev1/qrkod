import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azRequests } from "@/lib/i18n/az/requests";
import { azTickets, formatDateTime } from "@/lib/i18n/az/tickets";
import { selectAll } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import { ticketAction } from "@/lib/tickets/actions";
import { canPerform, OPEN_STATUSES, TICKET_STATUSES } from "@/lib/tickets/status";
import { listAssignableTechnicians } from "@/lib/tickets/technicians";
import {
  createdRange,
  matchesSearch,
  needsReassign,
  parseFilters,
  type Filters,
  type SearchParams,
} from "./filters";
import { countByStatus } from "./progress";
import styles from "./requests.module.css";

const text = azRequests;

/** The list's address with another status and the same other filters. */
function tabHref(filters: Filters, status: Filters["status"]) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (status !== "open") params.set("status", status);
  if (filters.technicianId) params.set("technician", filters.technicianId);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  return params.size ? `/admin/requests?${params}` : "/admin/requests";
}

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requirePermission("tickets.view");
  const filters = parseFilters(await searchParams);
  const { query, status, technicianId, from, to } = filters;
  const created = createdRange(filters);

  const supabase = await createClient();
  const [all, assignable] = await Promise.all([
    // Every status: the tabs count them.
    selectAll((first, last) => {
      let rows = supabase
        .from("tickets")
        // One literal: the result's type is read from it.
        .select(
          "id, number, status, fault_type, contact_phone, created_at, technician_id, customers(name), equipment(code), technician:profiles!technician_id(full_name)",
        )
        .is("deleted_at", null);
      if (created.gte) rows = rows.gte("created_at", created.gte);
      if (created.lt) rows = rows.lt("created_at", created.lt);
      return rows
        .order("created_at", { ascending: false })
        .order("number", { ascending: false })
        .range(first, last);
    }),
    listAssignableTechnicians(),
  ]);

  const found = all.filter(
    (t) =>
      (!technicianId || t.technician_id === technicianId) &&
      matchesSearch(query, {
        number: t.number,
        store: t.customers?.name,
        code: t.equipment?.code,
        phone: t.contact_phone,
      }),
  );
  const counts = countByStatus(found);
  const openCount = OPEN_STATUSES.reduce((sum, s) => sum + counts[s], 0);
  const tickets = found.filter(
    (t) =>
      status === "all" ||
      (status === "open" ? OPEN_STATUSES.includes(t.status) : t.status === status),
  );

  // Whoever can be assigned, plus former technicians who appear on these tickets.
  const technicians = new Map(assignable.map((t) => [t.id, t.fullName]));
  for (const t of all) {
    if (t.technician_id && t.technician) technicians.set(t.technician_id, t.technician.full_name);
  }
  if (technicianId && !technicians.has(technicianId)) {
    technicians.set(technicianId, text.selectedTechnician);
  }

  const tabs = [
    { value: "open", label: text.openTickets, count: openCount },
    ...TICKET_STATUSES.map((s) => ({ value: s, label: azTickets.statuses[s], count: counts[s] })),
    { value: "all", label: text.allStatuses, count: found.length },
  ] as const;

  return (
    <>
      <PageHeader title={az.sections.requests} subtitle={text.summary(tickets.length, counts.new)} />

      <nav className={styles.tabs} aria-label={text.statusTabs}>
        {tabs.map((tab) => (
          <Link
            key={tab.value}
            href={tabHref(filters, tab.value)}
            data-status={tab.value}
            aria-current={tab.value === status ? "page" : undefined}
          >
            {tab.label}
            <span className={styles.count}>{tab.count}</span>
          </Link>
        ))}
      </nav>

      <form className="toolbar" action="/admin/requests" key={JSON.stringify(filters)}>
        <input
          name="q"
          type="search"
          className={styles.search}
          placeholder={text.search}
          aria-label={az.common.search}
          defaultValue={query}
        />
        {status !== "open" && <input type="hidden" name="status" value={status} />}
        <select name="technician" aria-label={azTickets.technician} defaultValue={technicianId}>
          <option value="">{text.allTechnicians}</option>
          {[...technicians]
            .sort(([, a], [, b]) => a.localeCompare(b, "az"))
            .map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
        </select>
        <label>
          {text.from} <input name="from" type="date" defaultValue={from} />
        </label>
        <label>
          {text.to} <input name="to" type="date" defaultValue={to} />
        </label>
        <button type="submit">{az.common.search}</button>
        <Link href="/admin/requests">{text.reset}</Link>
      </form>

      {tickets.length === 0 ? (
        <EmptyState title={text.nothing} />
      ) : (
        <div className={`table-wrap ${styles.list}`}>
          <table>
            <thead>
              <tr>
                <th>{azTickets.number}</th>
                <th>{azTickets.status}</th>
                <th>{azTickets.store}</th>
                <th>{azTickets.fault}</th>
                <th>{azTickets.contactPhone}</th>
                <th>{azTickets.technician}</th>
                <th>{az.common.actions}</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => {
                const stranded = needsReassign(t, assignable);
                const seen = { status: t.status, technicianId: t.technician_id };
                const href = `/admin/requests/${t.id}`;
                const nextLink =
                  t.status === "accepted" && canPerform("assign", seen, user)
                    ? text.sendToTechnician
                    : t.status === "awaiting_confirmation" && canPerform("close", seen, user)
                      ? text.reviewAndClose
                      : null;
                return (
                  <tr
                    key={t.id}
                    data-status={t.status}
                    className={stranded ? styles.stranded : undefined}
                  >
                    <td data-label={azTickets.number}>
                      <Link href={href} className={styles.number}>
                        {azTickets.number}
                        {t.number}
                      </Link>
                      <div className="muted">{formatDateTime(t.created_at)}</div>
                    </td>
                    <td data-label={azTickets.status}>
                      <StatusBadge status={t.status} />
                    </td>
                    <td data-label={azTickets.store}>
                      <strong>{t.customers?.name}</strong>
                      <div className="muted">{t.equipment?.code}</div>
                    </td>
                    <td data-label={azTickets.fault}>{azTickets.faults[t.fault_type]}</td>
                    <td data-label={azTickets.contactPhone} className={styles.nowrap}>
                      {t.contact_phone}
                    </td>
                    <td data-label={azTickets.technician}>
                      {t.technician?.full_name ?? "—"}
                      {stranded && <div className="error">{text.needsReassign}</div>}
                    </td>
                    <td data-label={az.common.actions}>
                      <div className="row-actions">
                        <Link href={href} className="button secondary small">
                          {text.view}
                        </Link>
                        {canPerform("accept", seen, user) && (
                          <ActionForm
                            action={ticketAction.bind(null, t.id, "accept", seen)}
                            submitLabel={azTickets.actions.accept}
                            buttonClassName="small"
                          />
                        )}
                        {nextLink && (
                          <Link href={`${href}#actions`} className="button small">
                            {nextLink}
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
