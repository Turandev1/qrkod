import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az/directory";
import { matches } from "@/lib/search";
import { selectAll } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import { archiveCustomer, restoreCustomer } from "./actions";

const text = azDirectory.customers;

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; archived?: string | string[] }>;
}) {
  const user = await requirePermission("customers.view");
  const can = user.permissions;
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const archived = params.archived === "1";

  const supabase = await createClient();
  const all = await selectAll((from, to) => {
    const rows = supabase.from("customers").select("id, name, address, phone");
    return (archived ? rows.not("deleted_at", "is", null) : rows.is("deleted_at", null))
      .order("name")
      .order("id")
      .range(from, to);
  });
  const customers = all.filter((c) => matches(query, c.name, c.address, c.phone));

  const filtered = Boolean(query);

  return (
    <>
      <PageHeader
        title={az.nav.customers}
        subtitle={archived ? az.common.showArchived : undefined}
        actions={
          can.has("customers.create") && (
            <Link href="/admin/customers/new" className="button">
              + {text.add}
            </Link>
          )
        }
      />

      <form className="toolbar" role="search">
        <input
          name="q"
          type="search"
          placeholder={text.search}
          aria-label={text.search}
          defaultValue={query}
          autoComplete="off"
        />
        {archived && <input type="hidden" name="archived" value="1" />}
        <button type="submit">{az.common.search}</button>
        <div className="segmented">
          <Link
            href={`/admin/customers${query ? `?q=${encodeURIComponent(query)}` : ""}`}
            aria-current={!archived ? "page" : undefined}
          >
            {az.common.showCurrent}
          </Link>
          <Link
            href={`/admin/customers?archived=1${query ? `&q=${encodeURIComponent(query)}` : ""}`}
            aria-current={archived ? "page" : undefined}
          >
            {az.common.showArchived}
          </Link>
        </div>
        {query && (
          <Link
            href={archived ? "/admin/customers?archived=1" : "/admin/customers"}
            className="button secondary small"
          >
            {az.common.clear}
          </Link>
        )}
        <span className="toolbar__count" aria-live="polite">
          {customers.length} / {all.length}
        </span>
      </form>

      {customers.length === 0 ? (
        <EmptyState
          icon={filtered ? "🔎" : "🏪"}
          title={filtered ? az.common.noResults : az.common.empty}
          text={filtered ? az.common.noResultsFor(query) : undefined}
          action={
            can.has("customers.create") && !archived ? (
              <Link href="/admin/customers/new" className="button">
                + {text.add}
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">{text.name}</th>
                <th scope="col">{text.address}</th>
                <th scope="col">{text.phone}</th>
                <th scope="col">{az.common.actions}</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>
                      {can.has("equipment.view") ? (
                        <Link
                          href={`/admin/equipment?customer=${c.id}${archived ? "&archived=1" : ""}`}
                        >
                          {c.name}
                        </Link>
                      ) : (
                        c.name
                      )}
                    </strong>{" "}
                    {archived && <span className="badge">{az.common.archived}</span>}
                  </td>
                  <td>{c.address}</td>
                  <td>{c.phone ?? <span className="muted">—</span>}</td>
                  <td>
                    <div className="row-actions">
                      {can.has("equipment.view") && (
                        <Link
                          className="button secondary small"
                          href={`/admin/equipment?customer=${c.id}${archived ? "&archived=1" : ""}`}
                        >
                          {text.fridges}
                        </Link>
                      )}
                      {!archived && can.has("equipment.print_qr") && (
                        <Link className="button secondary small" href={`/admin/qr?customer=${c.id}`}>
                          {azDirectory.printQr}
                        </Link>
                      )}
                      {!archived && can.has("customers.edit") && (
                        <Link className="button secondary small" href={`/admin/customers/${c.id}`}>
                          {az.common.edit}
                        </Link>
                      )}
                      {can.has("customers.delete") && (
                        <ActionForm
                          key={`${c.id}:${archived}`}
                          action={(archived ? restoreCustomer : archiveCustomer).bind(null, c.id)}
                          submitLabel={archived ? az.common.restore : az.common.archive}
                          confirm={archived ? undefined : text.archiveConfirm}
                          buttonClassName={archived ? "secondary small" : "danger small"}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}