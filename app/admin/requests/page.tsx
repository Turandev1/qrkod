import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azRequests } from "@/lib/i18n/az/requests";
import { azTickets, formatDateTime } from "@/lib/i18n/az/tickets";
import { selectAll } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import { OPEN_STATUSES, TICKET_STATUSES } from "@/lib/tickets/status";
import { listAssignableTechnicians } from "@/lib/tickets/technicians";
import styles from "./requests.module.css";
import {
  createdRange,
  matchesSearch,
  needsReassign,
  parseFilters,
  type SearchParams,
} from "./filters";

const text = azRequests;

export default async function DispatchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePermission("tickets.view");
  const filters = parseFilters(await searchParams);
  const { query, status, technicianId, from, to } = filters;
  const created = createdRange(filters);

  const supabase = await createClient();
  const [all, assignable] = await Promise.all([
    selectAll((first, last) => {
      let rows = supabase
        .from("tickets")
        // One literal: the result's type is read from it.
        .select(
          "id, number, status, fault_type, contact_phone, created_at, technician_id, customers(name), equipment(code), technician:profiles!technician_id(full_name)",
        )
        .is("deleted_at", null);
      if (status === "open") rows = rows.in("status", OPEN_STATUSES);
      else if (status !== "all") rows = rows.eq("status", status);
      if (created.gte) rows = rows.gte("created_at", created.gte);
      if (created.lt) rows = rows.lt("created_at", created.lt);
      return rows
        .order("created_at", { ascending: false })
        .order("number", { ascending: false })
        .range(first, last);
    }),
    listAssignableTechnicians(),
  ]);

  const tickets = all.filter(
    (t) =>
      (!technicianId || t.technician_id === technicianId) &&
      matchesSearch(query, {
        number: t.number,
        store: t.customers?.name,
        code: t.equipment?.code,
        phone: t.contact_phone,
      }),
  );

  // Whoever can be assigned, plus former technicians who appear on these tickets.
  const technicians = new Map(assignable.map((t) => [t.id, t.fullName]));
  for (const t of all) {
    if (t.technician_id && t.technician) technicians.set(t.technician_id, t.technician.full_name);
  }
  if (technicianId && !technicians.has(technicianId)) {
    technicians.set(technicianId, text.selectedTechnician);
  }

  return (
    <>
      <div className="page-head">
        <h1>{az.sections.dispatch}</h1>
      </div>

      <form className="toolbar" key={JSON.stringify(filters)}>
        <input
          name="q"
          type="search"
          className={styles.search}
          placeholder={text.search}
          aria-label={az.common.search}
          defaultValue={query}
        />
        <select
          name="status"
          aria-label={azTickets.status}
          defaultValue={status === "open" ? "" : status}
        >
          <option value="">{text.openTickets}</option>
          <option value="all">{text.allStatuses}</option>
          {TICKET_STATUSES.map((s) => (
            <option key={s} value={s}>
              {azTickets.statuses[s]}
            </option>
          ))}
        </select>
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
        <p className="muted">{az.common.empty}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{azTickets.number}</th>
                <th>{azTickets.openedAt}</th>
                <th>{azTickets.status}</th>
                <th>{azTickets.store}</th>
                <th>{azTickets.equipment}</th>
                <th>{azTickets.fault}</th>
                <th>{azTickets.contactPhone}</th>
                <th>{azTickets.technician}</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => {
                const stranded = needsReassign(t, assignable);
                return (
                  <tr key={t.id} className={stranded ? styles.stranded : undefined}>
                    <td>
                      <Link href={`/admin/requests/${t.id}`}>{t.number}</Link>
                    </td>
                    <td className={styles.nowrap}>{formatDateTime(t.created_at)}</td>
                    <td>
                      <span className="badge">{azTickets.statuses[t.status]}</span>
                    </td>
                    <td>{t.customers?.name}</td>
                    <td className={styles.nowrap}>{t.equipment?.code}</td>
                    <td>{azTickets.faults[t.fault_type]}</td>
                    <td className={styles.nowrap}>{t.contact_phone}</td>
                    <td>
                      {t.technician?.full_name}
                      {stranded && <div className="error">{text.needsReassign}</div>}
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
