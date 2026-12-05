import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { isUuid } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az/directory";
import { matches } from "@/lib/search";
import { selectAll } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import { archiveEquipment, restoreEquipment } from "./actions";

const text = azDirectory.equipment;

/** The list's address with the given filters. */
function listHref(customer: string, archived: boolean) {
  const params = new URLSearchParams();
  if (customer) params.set("customer", customer);
  if (archived) params.set("archived", "1");
  return params.size ? `/admin/equipment?${params}` : "/admin/equipment";
}

export default async function EquipmentPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    archived?: string | string[];
    customer?: string | string[];
  }>;
}) {
  const user = await requirePermission("equipment.view");
  const can = user.permissions;
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const archived = params.archived === "1";
  const customer =
    typeof params.customer === "string" && isUuid(params.customer) ? params.customer : "";

  const supabase = await createClient();
  let store: { name: string; deleted_at: string | null } | null = null;
  if (customer) {
    const { data, error } = await supabase
      .from("customers")
      .select("name, deleted_at")
      .eq("id", customer)
      .maybeSingle();
    if (error) throw new Error("Could not read the store", { cause: error });
    store = data;
  }

  const all = await selectAll((from, to) => {
    let rows = supabase
      .from("equipment")
      .select("id, code, model, serial_number, customers(name)");
    if (customer) rows = rows.eq("customer_id", customer);
    return (archived ? rows.not("deleted_at", "is", null) : rows.is("deleted_at", null))
      .order("code")
      .range(from, to);
  });
  const fridges = all.filter((e) =>
    matches(query, e.code, e.model, e.serial_number, e.customers?.name),
  );

  return (
    <>
      <div className="page-head">
        <h1>
          {az.nav.equipment}
          {store && `: ${store.name}`}
        </h1>
        {can.has("equipment.create") && !store?.deleted_at && (
          <Link
            href={customer ? `/admin/equipment/new?customer=${customer}` : "/admin/equipment/new"}
            className="button"
          >
            {text.add}
          </Link>
        )}
      </div>

      <p className="toolbar">
        {can.has("customers.view") && (
          <Link href="/admin/customers">← {az.nav.customers}</Link>
        )}
        {customer && <Link href={listHref("", archived)}>{text.all}</Link>}
        {customer && can.has("customers.edit") && !store?.deleted_at && (
          <Link href={`/admin/customers/${customer}`}>{azDirectory.customers.editTitle}</Link>
        )}
        {customer && can.has("equipment.print_qr") && !store?.deleted_at && (
          <Link href={`/admin/qr?customer=${customer}`}>{azDirectory.printQr}</Link>
        )}
      </p>

      <form className="toolbar" key={`${customer}:${archived}:${query}`}>
        <input name="q" type="search" placeholder={text.search} defaultValue={query} />
        {customer && <input type="hidden" name="customer" value={customer} />}
        {archived && <input type="hidden" name="archived" value="1" />}
        <button type="submit">{az.common.search}</button>
        <Link href={listHref(customer, !archived)}>
          {archived ? az.common.showCurrent : az.common.showArchived}
        </Link>
      </form>

      {fridges.length === 0 ? (
        <p className="muted">{az.common.empty}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{text.code}</th>
                <th>{text.model}</th>
                <th>{text.serial}</th>
                <th>{text.store}</th>
                <th>{az.common.actions}</th>
              </tr>
            </thead>
            <tbody>
              {fridges.map((e) => (
                <tr key={e.id}>
                  <td>
                    {e.code} {archived && <span className="badge">{az.common.archived}</span>}
                  </td>
                  <td>{e.model}</td>
                  <td>{e.serial_number}</td>
                  <td>{e.customers?.name}</td>
                  <td>
                    <div className="row-actions">
                      {!archived && can.has("equipment.print_qr") && (
                        <Link className="button secondary small" href={`/admin/qr?equipment=${e.id}`}>
                          {azDirectory.printQr}
                        </Link>
                      )}
                      {!archived && can.has("equipment.edit") && (
                        <Link className="button secondary small" href={`/admin/equipment/${e.id}`}>
                          {az.common.edit}
                        </Link>
                      )}
                      {can.has("equipment.delete") && (
                        <ActionForm
                          key={`${e.id}:${archived}`}
                          action={(archived ? restoreEquipment : archiveEquipment).bind(null, e.id)}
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
