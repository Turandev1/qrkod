import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az-directory";
import { selectAll } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import { archiveCustomer, restoreCustomer } from "./actions";
import { matches } from "./matches";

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

  return (
    <>
      <div className="page-head">
        <h1>{az.nav.customers}</h1>
        {can.has("customers.create") && (
          <Link href="/admin/customers/new" className="button">
            {text.add}
          </Link>
        )}
      </div>

      <form className="toolbar" key={`${archived}:${query}`}>
        <input name="q" type="search" placeholder={text.search} defaultValue={query} />
        {archived && <input type="hidden" name="archived" value="1" />}
        <button type="submit">{az.common.search}</button>
        <Link href={archived ? "/admin/customers" : "/admin/customers?archived=1"}>
          {archived ? az.common.showCurrent : az.common.showArchived}
        </Link>
      </form>

      {customers.length === 0 ? (
        <p className="muted">{az.common.empty}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{text.name}</th>
                <th>{text.address}</th>
                <th>{text.phone}</th>
                <th>{az.common.actions}</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td>
                    {c.name} {archived && <span className="badge">{az.common.archived}</span>}
                  </td>
                  <td>{c.address}</td>
                  <td>{c.phone}</td>
                  <td>
                    <div className="row-actions">
                      {can.has("equipment.view") && (
                        <Link
                          href={`/admin/equipment?customer=${c.id}${archived ? "&archived=1" : ""}`}
                        >
                          {text.fridges}
                        </Link>
                      )}
                      {!archived && can.has("equipment.print_qr") && (
                        <Link href={`/admin/qr?customer=${c.id}`}>{azDirectory.printQr}</Link>
                      )}
                      {!archived && can.has("customers.edit") && (
                        <Link href={`/admin/customers/${c.id}`}>{az.common.edit}</Link>
                      )}
                      {can.has("customers.delete") && (
                        <ActionForm
                          key={`${c.id}:${archived}`}
                          action={(archived ? restoreCustomer : archiveCustomer).bind(null, c.id)}
                          submitLabel={archived ? az.common.restore : az.common.archive}
                          confirm={archived ? undefined : text.archiveConfirm}
                          buttonClassName="secondary"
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
