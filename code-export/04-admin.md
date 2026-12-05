# Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar

## İstinadlar (kod burada təkrarlanmır)

Bu fayldakı kodun birbaşa və ya dolayı istifadə etdiyi, başqa faylda yerləşən kod:

- [01-ortaq.md](01-ortaq.md): `app/admin/customers/matches.ts`, `components/action-form.tsx`, `components/nav-link.tsx`, `components/panel-shell.tsx`, `components/sidebar-menu.tsx`, `lib/admin/sections.ts`, `lib/auth/actions.ts`, `lib/auth/identifier.ts`, `lib/auth/load-user.ts`, `lib/auth/session.ts`, `lib/auth/types.ts`, `lib/env.ts`, `lib/forms.ts`, `lib/i18n/az-tech.ts`, `lib/i18n/az.ts`, `lib/rbac/permissions.ts`, `lib/supabase/admin.ts`, `lib/supabase/cookies.ts`, `lib/supabase/select-all.ts`, `lib/supabase/server.ts`
- [08-verilenler-bazasi.md](08-verilenler-bazasi.md): `lib/supabase/database.types.ts`

## `app/admin/customers/[id]/page.tsx`

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { isUuid } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az-directory";
import { createClient } from "@/lib/supabase/server";
import { updateCustomer } from "../actions";
import { CustomerFields } from "../customer-fields";

export default async function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("customers.edit");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .select("name, address, phone, lat, lng")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error("Could not read the store", { cause: error });
  if (!data) notFound();

  return (
    <>
      <div className="page-head">
        <h1>{azDirectory.customers.editTitle}</h1>
        <Link href="/admin/customers">{az.common.back}</Link>
      </div>
      <p className="toolbar">
        {user.permissions.has("equipment.view") && (
          <Link href={`/admin/equipment?customer=${id}`}>{azDirectory.customers.fridges}</Link>
        )}
        {user.permissions.has("equipment.print_qr") && (
          <Link href={`/admin/qr?customer=${id}`}>{azDirectory.printQr}</Link>
        )}
      </p>
      <div className="card">
        <ActionForm key={id} action={updateCustomer.bind(null, id)} submitLabel={az.common.save}>
          <CustomerFields customer={data} />
        </ActionForm>
      </div>
    </>
  );
}
```

## `app/admin/customers/actions.ts`

```ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { normalizePhone } from "@/lib/auth/identifier";
import { requirePermission } from "@/lib/auth/session";
import { field, isUuid, type FormState } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az-directory";
import { createClient } from "@/lib/supabase/server";

const LIST = "/admin/customers";
const text = azDirectory.customers;

/** A decimal with a point or a comma; null when it is not a number within the limit. */
function coordinate(value: string, limit: number): number | null {
  const normal = value.replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(normal)) return null;
  const number = Number(normal);
  return Math.abs(number) <= limit ? number : null;
}

function readCustomer(data: FormData) {
  const name = field(data, "name");
  const address = field(data, "address");
  const phoneInput = field(data, "phone");
  const latInput = field(data, "lat");
  const lngInput = field(data, "lng");
  if (!name) return { error: text.nameRequired };
  if (!address) return { error: text.addressRequired };

  const phone = phoneInput ? normalizePhone(phoneInput) : null;
  if (phoneInput && !phone) return { error: az.common.invalidPhone };

  if (!latInput !== !lngInput) return { error: text.coordinatesBoth };
  const lat = latInput ? coordinate(latInput, 90) : null;
  const lng = lngInput ? coordinate(lngInput, 180) : null;
  if (latInput && (lat === null || lng === null)) return { error: text.coordinatesInvalid };

  return { values: { name, address, phone, lat, lng } };
}

function failed(cause: unknown): FormState {
  console.error("Store action failed:", cause);
  return { error: az.common.failed };
}

export async function createCustomer(_previous: FormState, data: FormData): Promise<FormState> {
  await requirePermission("customers.create");
  const { values, error: invalid } = readCustomer(data);
  if (!values) return { error: invalid };

  const supabase = await createClient();
  const { error } = await supabase.from("customers").insert(values);
  if (error) return failed(error);

  revalidatePath(LIST);
  redirect(LIST);
}

export async function updateCustomer(
  id: string,
  _previous: FormState,
  data: FormData,
): Promise<FormState> {
  await requirePermission("customers.edit");
  if (!isUuid(id)) return { error: az.common.failed };
  const { values, error: invalid } = readCustomer(data);
  if (!values) return { error: invalid };

  const supabase = await createClient();
  // An update that matches no row is not an error, so ask for what was changed.
  const { data: changed, error } = await supabase
    .from("customers")
    .update(values)
    .eq("id", id)
    .is("deleted_at", null)
    .select("id");
  if (error || !changed.length) return failed(error);

  revalidatePath(LIST);
  return { ok: az.common.saved };
}

export async function archiveCustomer(id: string): Promise<FormState> {
  const user = await requirePermission("customers.delete");
  if (!isUuid(id)) return { error: az.common.failed };
  // Without this permission RLS hides the fridges and the check below would always pass.
  if (!user.permissions.has("equipment.view")) return { error: az.common.denied };

  const supabase = await createClient();
  const fridges = await supabase
    .from("equipment")
    .select("id")
    .eq("customer_id", id)
    .is("deleted_at", null)
    .limit(1);
  if (fridges.error) return failed(fridges.error);
  if (fridges.data.length) return { error: text.hasFridges };

  const { data: changed, error } = await supabase
    .from("customers")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .is("deleted_at", null)
    .select("id");
  if (error || !changed.length) return failed(error);

  revalidatePath(LIST);
  return {};
}

export async function restoreCustomer(id: string): Promise<FormState> {
  await requirePermission("customers.delete");
  if (!isUuid(id)) return { error: az.common.failed };

  const supabase = await createClient();
  const { data: changed, error } = await supabase
    .from("customers")
    .update({ deleted_at: null })
    .eq("id", id)
    .not("deleted_at", "is", null)
    .select("id");
  if (error || !changed.length) return failed(error);

  revalidatePath(LIST);
  return {};
}
```

## `app/admin/customers/customer-fields.tsx`

```tsx
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az-directory";

const text = azDirectory.customers;

export function CustomerFields({
  customer,
}: {
  customer?: {
    name: string;
    address: string;
    phone: string | null;
    lat: number | null;
    lng: number | null;
  };
}) {
  return (
    <>
      <label>
        {text.name}
        <input name="name" required defaultValue={customer?.name} />
      </label>
      <label>
        {text.address}
        <input name="address" required defaultValue={customer?.address} />
      </label>
      <label>
        {text.phone} {az.common.optional}
        <input name="phone" type="tel" defaultValue={customer?.phone ?? ""} />
      </label>
      <label>
        {text.lat} {az.common.optional}
        <input name="lat" inputMode="decimal" defaultValue={customer?.lat ?? ""} />
      </label>
      <label>
        {text.lng} {az.common.optional}
        <input name="lng" inputMode="decimal" defaultValue={customer?.lng ?? ""} />
      </label>
    </>
  );
}
```

## `app/admin/customers/new/page.tsx`

```tsx
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az-directory";
import { createCustomer } from "../actions";
import { CustomerFields } from "../customer-fields";

export default async function NewCustomerPage() {
  await requirePermission("customers.create");

  return (
    <>
      <div className="page-head">
        <h1>{azDirectory.customers.add}</h1>
        <Link href="/admin/customers">{az.common.back}</Link>
      </div>
      <div className="card">
        <ActionForm action={createCustomer} submitLabel={az.common.add}>
          <CustomerFields />
        </ActionForm>
      </div>
    </>
  );
}
```

## `app/admin/customers/page.tsx`

```tsx
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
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
          title={filtered ? "Nəticə tapılmadı" : az.common.empty}
          text={filtered ? `"${query}" üzrə heç nə tapılmadı.` : undefined}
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
                    <strong>{c.name}</strong>{" "}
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
```

## `app/admin/equipment/[id]/page.tsx`

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { isUuid } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az-directory";
import { createClient } from "@/lib/supabase/server";
import { updateEquipment } from "../actions";
import { EquipmentFields } from "../equipment-fields";

export default async function EditEquipmentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("equipment.edit");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("equipment")
    .select("code, model, serial_number, customer_id")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error("Could not read the fridge", { cause: error });
  if (!data) notFound();

  return (
    <>
      <div className="page-head">
        <h1>
          {azDirectory.equipment.editTitle}: {data.code}
        </h1>
        <Link href="/admin/equipment">{az.common.back}</Link>
      </div>
      {user.permissions.has("equipment.print_qr") && (
        <p>
          <Link href={`/admin/qr?equipment=${id}`}>{azDirectory.printQr}</Link>
        </p>
      )}
      <div className="card">
        <ActionForm key={id} action={updateEquipment.bind(null, id)} submitLabel={az.common.save}>
          <EquipmentFields equipment={data} />
        </ActionForm>
      </div>
    </>
  );
}
```

## `app/admin/equipment/actions.ts`

```ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { field, isUuid, type FormState } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az-directory";
import { createClient } from "@/lib/supabase/server";

const LIST = "/admin/equipment";
const text = azDirectory.equipment;

// code and qr_token are never read from the form: the database generates them.
function readEquipment(data: FormData) {
  return {
    customer_id: field(data, "customer_id"),
    model: field(data, "model") || null,
    serial_number: field(data, "serial_number") || null,
  };
}

function failed(cause: unknown): FormState {
  console.error("Fridge action failed:", cause);
  return { error: az.common.failed };
}

/** A fridge can only be put into a store that exists and is not archived. */
async function checkStore(
  supabase: Awaited<ReturnType<typeof createClient>>,
  id: string,
): Promise<FormState | null> {
  if (!isUuid(id)) return { error: text.storeRequired };
  const { data, error } = await supabase
    .from("customers")
    .select("id")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) return failed(error);
  return data ? null : { error: text.storeRequired };
}

export async function createEquipment(_previous: FormState, data: FormData): Promise<FormState> {
  await requirePermission("equipment.create");
  const values = readEquipment(data);

  const supabase = await createClient();
  const rejected = await checkStore(supabase, values.customer_id);
  if (rejected) return rejected;

  // There is exactly one owner company for now.
  const owner = await supabase.from("owner_companies").select("id").single();
  if (owner.error) return failed(owner.error);

  const { error } = await supabase
    .from("equipment")
    .insert({ ...values, owner_company_id: owner.data.id });
  if (error) return failed(error);

  revalidatePath(LIST);
  redirect(`${LIST}?customer=${values.customer_id}`);
}

export async function updateEquipment(
  id: string,
  _previous: FormState,
  data: FormData,
): Promise<FormState> {
  await requirePermission("equipment.edit");
  if (!isUuid(id)) return { error: az.common.failed };
  const values = readEquipment(data);

  const supabase = await createClient();
  const rejected = await checkStore(supabase, values.customer_id);
  if (rejected) return rejected;

  // An update that matches no row is not an error, so ask for what was changed.
  const { data: changed, error } = await supabase
    .from("equipment")
    .update(values)
    .eq("id", id)
    .is("deleted_at", null)
    .select("id");
  if (error || !changed.length) return failed(error);

  revalidatePath(LIST);
  return { ok: az.common.saved };
}

export async function archiveEquipment(id: string): Promise<FormState> {
  await requirePermission("equipment.delete");
  if (!isUuid(id)) return { error: az.common.failed };

  const supabase = await createClient();
  const { data: changed, error } = await supabase
    .from("equipment")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .is("deleted_at", null)
    .select("id");
  // restrict_violation: the fridge has an open ticket.
  if (error?.code === "23001") return { error: text.hasOpenTicket };
  if (error || !changed.length) return failed(error);

  revalidatePath(LIST);
  return {};
}

export async function restoreEquipment(id: string): Promise<FormState> {
  await requirePermission("equipment.delete");
  if (!isUuid(id)) return { error: az.common.failed };

  const supabase = await createClient();
  const fridge = await supabase
    .from("equipment")
    .select("customers(deleted_at)")
    .eq("id", id)
    .maybeSingle();
  if (fridge.error || !fridge.data) return failed(fridge.error);
  // RLS hides the store from someone without customers.view: then it cannot be checked.
  if (!fridge.data.customers) return { error: az.common.denied };
  if (fridge.data.customers.deleted_at) return { error: text.storeArchived };

  const { data: changed, error } = await supabase
    .from("equipment")
    .update({ deleted_at: null })
    .eq("id", id)
    .not("deleted_at", "is", null)
    .select("id");
  if (error || !changed.length) return failed(error);

  revalidatePath(LIST);
  return {};
}
```

## `app/admin/equipment/equipment-fields.tsx`

```tsx
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az-directory";
import { selectAll } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";

const text = azDirectory.equipment;

/** The form fields; the store list offers only stores that are not archived. */
export async function EquipmentFields({
  equipment,
}: {
  equipment?: { customer_id?: string; model?: string | null; serial_number?: string | null };
}) {
  const supabase = await createClient();
  const stores = await selectAll((from, to) =>
    supabase
      .from("customers")
      .select("id, name, address")
      .is("deleted_at", null)
      .order("name")
      .order("id")
      .range(from, to),
  );
  const selected = stores.some((s) => s.id === equipment?.customer_id)
    ? equipment?.customer_id
    : "";

  return (
    <>
      <label>
        {text.store}
        <select name="customer_id" required defaultValue={selected}>
          <option value="">{text.chooseStore}</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.address})
            </option>
          ))}
        </select>
      </label>
      <label>
        {text.model} {az.common.optional}
        <input name="model" defaultValue={equipment?.model ?? ""} />
      </label>
      <label>
        {text.serial} {az.common.optional}
        <input name="serial_number" defaultValue={equipment?.serial_number ?? ""} />
      </label>
    </>
  );
}
```

## `app/admin/equipment/new/page.tsx`

```tsx
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az-directory";
import { createEquipment } from "../actions";
import { EquipmentFields } from "../equipment-fields";

export default async function NewEquipmentPage({
  searchParams,
}: {
  searchParams: Promise<{ customer?: string | string[] }>;
}) {
  await requirePermission("equipment.create");
  const { customer } = await searchParams;

  return (
    <>
      <div className="page-head">
        <h1>{azDirectory.equipment.add}</h1>
        <Link href="/admin/equipment">{az.common.back}</Link>
      </div>
      <div className="card">
        <p className="muted">{azDirectory.equipment.codeNote}</p>
        <ActionForm action={createEquipment} submitLabel={az.common.add}>
          <EquipmentFields
            equipment={{ customer_id: typeof customer === "string" ? customer : undefined }}
          />
        </ActionForm>
      </div>
    </>
  );
}
```

## `app/admin/equipment/page.tsx`

```tsx
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { isUuid } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az-directory";
import { selectAll } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import { matches } from "../customers/matches";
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

      {customer && (
        <p className="toolbar">
          <Link href={listHref("", archived)}>{text.all}</Link>
          {can.has("equipment.print_qr") && !store?.deleted_at && (
            <Link href={`/admin/qr?customer=${customer}`}>{azDirectory.printQr}</Link>
          )}
        </p>
      )}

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
```

## `app/admin/layout.tsx`

```tsx
export { PanelShell as default } from "@/components/panel-shell";
```

## `app/admin/page.tsx`

```tsx
import Link from "next/link";
import { ADMIN_SECTIONS } from "@/lib/admin/sections";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";

export default async function AdminPage() {
  const user = await requirePermission("users.view");

  return (
    <>
      <div className="page-head">
        <h1>{az.sections.admin}</h1>
      </div>
      <div className="card-grid">
        {ADMIN_SECTIONS.filter((s) => user.permissions.has(s.permission)).map((s) => (
          <Link key={s.href} href={s.href} className="card tile">
            {s.label}
          </Link>
        ))}
      </div>
    </>
  );
}
```

## `app/admin/users/[id]/page.tsx`

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { isUuid } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azUsers } from "@/lib/i18n/az-users";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { assignableRoles, isBanned, isPhoneLogin } from "../account";
import { deactivateUser, reactivateUser, resetPassword, updateUser } from "../actions";

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("users.edit");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const db = await createClient();
  const allowed = await db.rpc("can_manage_user", { target_id: id });
  if (allowed.error) throw new Error("Could not check the account", { cause: allowed.error });
  if (allowed.data !== true) notFound();

  const admin = createAdminClient();
  const [profile, account] = await Promise.all([
    admin.from("profiles").select("full_name, phone, role_id, is_active").eq("id", id).single(),
    admin.auth.admin.getUserById(id),
  ]);
  if (profile.error) throw new Error("Could not read the profile", { cause: profile.error });
  if (account.error) throw new Error("Could not read the account", { cause: account.error });

  const { full_name, phone, role_id, is_active } = profile.data;
  const { email, banned_until } = account.data.user;
  const phoneLogin = isPhoneLogin(email);
  const banned = isBanned(banned_until);
  const roles = await assignableRoles(db, role_id);
  // The profile and the ban can disagree after a failed step; then both buttons are offered.
  const canDeactivate = is_active || !banned;
  const partial = is_active === banned;

  return (
    <>
      <div className="page-head">
        <h1>{full_name}</h1>
        <Link href="/admin/users">{az.common.back}</Link>
      </div>
      <p>
        <span className="badge">{is_active ? azUsers.active : azUsers.inactive}</span>{" "}
        {!phoneLogin && `${azUsers.email}: ${email}`}
      </p>

      <div className="card-grid">
        <div className="card">
          <h2>{azUsers.details}</h2>
          <ActionForm action={updateUser.bind(null, id)} submitLabel={az.common.save}>
            <label>
              {azUsers.fullName}
              <input name="full_name" defaultValue={full_name} autoComplete="off" required />
            </label>
            <label>
              {phoneLogin ? azUsers.loginPhone : azUsers.contactPhone}
              <input
                name="phone"
                type="tel"
                defaultValue={phone ?? ""}
                autoComplete="off"
                required={phoneLogin}
              />
            </label>
            <label>
              {azUsers.role}
              <select name="role_id" defaultValue={role_id}>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </label>
          </ActionForm>
        </div>

        <div className="card">
          <h2>{azUsers.resetTitle}</h2>
          <p className="muted">{azUsers.resetHint}</p>
          <ActionForm
            action={resetPassword.bind(null, id)}
            submitLabel={azUsers.resetSubmit}
            resetOnSuccess
          >
            <label>
              {azUsers.newPassword}
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
              <span className="muted">{azUsers.passwordHint}</span>
            </label>
          </ActionForm>
        </div>

        <div className="card">
          <h2>{azUsers.status}</h2>
          {/* The same form stays mounted when the state flips, so its message is not lost. */}
          <ActionForm
            action={(canDeactivate ? deactivateUser : reactivateUser).bind(null, id)}
            submitLabel={canDeactivate ? azUsers.deactivate : azUsers.activate}
            confirm={canDeactivate ? azUsers.deactivateConfirm : undefined}
            buttonClassName={canDeactivate ? "danger" : undefined}
          />
          {partial && (
            <ActionForm action={reactivateUser.bind(null, id)} submitLabel={azUsers.activate} />
          )}
        </div>
      </div>
    </>
  );
}
```

## `app/admin/users/account.ts`

```ts
import "server-only";
import { PHONE_EMAIL_DOMAIN } from "@/lib/auth/identifier";
import type { Permission } from "@/lib/rbac/permissions";
import type { createClient } from "@/lib/supabase/server";

type Db = Awaited<ReturnType<typeof createClient>>;

// Whoever holds it works in the field and signs in by phone.
const TECHNICIAN: Permission = "tickets.work";

export const isPhoneLogin = (email: string | undefined) =>
  !!email?.endsWith(`@${PHONE_EMAIL_DOMAIN}`);

export const isBanned = (bannedUntil: string | undefined) =>
  !!bannedUntil && Date.parse(bannedUntil) > Date.now();

/** Whether an account with this role must have a phone; null when that could not be read. */
export async function needsPhone(db: Db, roleId: string): Promise<boolean | null> {
  const { data, error } = await db
    .from("role_permissions")
    .select("permission_key")
    .eq("role_id", roleId)
    .eq("permission_key", TECHNICIAN);
  if (error) {
    console.error("Could not read the role:", error.code, error.message);
    return null;
  }
  return data.length > 0;
}

/** Roles the signed-in user may give, plus `keep` (the role an account already has). */
export async function assignableRoles(db: Db, keep?: string) {
  const roles = await db
    .from("roles")
    .select("id, name, role_permissions(permission_key)")
    .order("name");
  if (roles.error) throw new Error("Could not read the roles", { cause: roles.error });

  const allowed = await Promise.all(
    roles.data.map(async ({ id }) => {
      if (id === keep) return true;
      const { data, error } = await db.rpc("can_manage_role", { target_role_id: id });
      if (error) throw new Error("Could not check the role", { cause: error });
      return data === true;
    }),
  );
  return roles.data
    .filter((_, i) => allowed[i])
    .map((role) => ({
      id: role.id,
      name: role.name,
      byPhone: role.role_permissions.some((p) => p.permission_key === TECHNICIAN),
    }));
}
```

## `app/admin/users/actions.ts`

```ts
"use server";

// Profiles and Auth users are written with the service_role client, which bypasses RLS.
// The checks here are therefore the only guard: every action does its own, first.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { loginEmail, normalizePhone } from "@/lib/auth/identifier";
import { requirePermission } from "@/lib/auth/session";
import { field, isUuid, type FormState } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azUsers } from "@/lib/i18n/az-users";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isPhoneLogin, needsPhone } from "./account";

// Supabase has no "forever"; this is 100 years.
const BAN = "876000h";

type Failure = { code?: string; message: string };

function log(what: string, ...errors: Failure[]) {
  console.error(what, ...errors.map((e) => `${e.code ?? ""} ${e.message}`.trim()));
}

const refresh = () => revalidatePath("/admin/users", "layout");

/** Null when the database says yes, otherwise what to tell the user. */
function refusal({ data, error }: { data: boolean | null; error: Failure | null }): string | null {
  if (error) {
    log("Permission check failed:", error);
    return az.common.failed;
  }
  return data === true ? null : az.common.denied;
}

/** The signed-in user's client, if the database lets them change this account. */
async function guardAccount(id: string) {
  await requirePermission("users.edit");
  if (!isUuid(id)) return { error: az.common.denied };
  // As the signed-in user: the function judges auth.uid().
  const db = await createClient();
  const error = refusal(await db.rpc("can_manage_user", { target_id: id }));
  return error ? { error } : { db };
}

// Not trimmed, and never returned or logged.
const passwordFrom = (data: FormData) => String(data.get("password") ?? "");

function passwordProblem(password: string): string | null {
  if (password.length < 8) return azUsers.passwordShort;
  // The Auth server's limit is in bytes.
  if (new TextEncoder().encode(password).length > 72) return azUsers.passwordLong;
  return null;
}

export async function createUser(_previous: FormState, data: FormData): Promise<FormState> {
  await requirePermission("users.create");

  const fullName = field(data, "full_name");
  const roleId = field(data, "role_id");
  if (!fullName) return { error: azUsers.nameRequired };
  if (!isUuid(roleId)) return { error: azUsers.roleRequired };

  const db = await createClient();
  const refused = refusal(await db.rpc("can_manage_role", { target_role_id: roleId }));
  if (refused) return { error: refused };
  const byPhone = await needsPhone(db, roleId);
  if (byPhone === null) return { error: az.common.failed };

  const typedPhone = field(data, "phone");
  const phone = typedPhone ? normalizePhone(typedPhone) : null;
  if (typedPhone && !phone) return { error: az.common.invalidPhone };

  const typedEmail = field(data, "email");
  // Without the "@" test, loginEmail would read a number in the e-mail field as a phone login.
  const email = byPhone
    ? phone && loginEmail(phone)
    : typedEmail.includes("@") && loginEmail(typedEmail);
  if (!email) return { error: byPhone ? azUsers.phoneRequired : azUsers.emailInvalid };

  const password = passwordFrom(data);
  const problem = passwordProblem(password);
  if (problem) return { error: problem };

  const admin = createAdminClient();
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) {
    const { code } = created.error;
    if (code === "email_exists") {
      return { error: byPhone ? azUsers.phoneTaken : azUsers.emailTaken };
    }
    if (code === "validation_failed") return { error: azUsers.emailInvalid };
    if (code === "weak_password") return { error: azUsers.passwordWeak };
    log("Could not create the Auth user:", created.error);
    return { error: az.common.failed };
  }

  const { id } = created.data.user;
  const profile = await admin
    .from("profiles")
    .insert({ id, full_name: fullName, phone, role_id: roleId });
  if (profile.error) {
    const removed = await admin.auth.admin.deleteUser(id);
    if (removed.error) {
      log(`Auth user ${id} has no profile and could not be removed:`, profile.error, removed.error);
      return { error: azUsers.leftover };
    }
    // The phone is the only unique column a new profile can collide on.
    if (profile.error.code === "23505") return { error: azUsers.phoneTaken };
    log("Could not create the profile:", profile.error);
    return { error: az.common.failed };
  }

  refresh();
  redirect("/admin/users");
}

/** Name, phone and role. */
export async function updateUser(
  id: string,
  _previous: FormState,
  data: FormData,
): Promise<FormState> {
  const { db, error } = await guardAccount(id);
  if (!db) return { error };

  const fullName = field(data, "full_name");
  const roleId = field(data, "role_id");
  if (!fullName) return { error: azUsers.nameRequired };
  if (!isUuid(roleId)) return { error: azUsers.roleRequired };
  const typedPhone = field(data, "phone");
  const phone = typedPhone ? normalizePhone(typedPhone) : null;
  if (typedPhone && !phone) return { error: az.common.invalidPhone };

  const admin = createAdminClient();
  const [before, account] = await Promise.all([
    admin.from("profiles").select("full_name, phone, role_id").eq("id", id).single(),
    admin.auth.admin.getUserById(id),
  ]);
  const readError = before.error ?? account.error;
  if (readError || !before.data || !account.data.user) {
    if (readError) log("Could not read the account:", readError);
    return { error: az.common.failed };
  }

  if (roleId !== before.data.role_id) {
    const refused = refusal(await db.rpc("can_manage_role", { target_role_id: roleId }));
    if (refused) return { error: refused };
  }
  const byPhone = await needsPhone(db, roleId);
  if (byPhone === null) return { error: az.common.failed };

  const { email } = account.data.user;
  const phoneLogin = isPhoneLogin(email);
  if (!phone && (phoneLogin || byPhone)) return { error: azUsers.phoneRequired };

  // Profile first: its unique phone rejects a taken number before the login is touched.
  const profile = await admin
    .from("profiles")
    .update({ full_name: fullName, phone, role_id: roleId })
    .eq("id", id);
  if (profile.error) {
    if (profile.error.code === "23505") return { error: azUsers.phoneTaken };
    log("Could not update the profile:", profile.error);
    return { error: az.common.failed };
  }

  // Compared with the Auth address, not the old profile, so saving again repairs a mismatch.
  const newEmail = phoneLogin && phone ? loginEmail(phone) : null;
  if (newEmail && newEmail !== email) {
    const moved = await admin.auth.admin.updateUserById(id, {
      email: newEmail,
      email_confirm: true,
    });
    if (moved.error) {
      log("Could not change the login phone:", moved.error);
      const reverted = await admin.from("profiles").update(before.data).eq("id", id);
      refresh();
      if (!reverted.error) return { error: azUsers.loginPhoneFailed };
      log(`Profile ${id} no longer matches its login:`, reverted.error);
      return { error: azUsers.phoneMismatch };
    }
  }

  refresh();
  return { ok: az.common.saved };
}

export async function resetPassword(
  id: string,
  _previous: FormState,
  data: FormData,
): Promise<FormState> {
  const { db, error } = await guardAccount(id);
  if (!db) return { error };

  const password = passwordFrom(data);
  const problem = passwordProblem(password);
  if (problem) return { error: problem };

  const admin = createAdminClient();
  const changed = await admin.auth.admin.updateUserById(id, { password });
  if (changed.error) {
    if (changed.error.code === "weak_password") return { error: azUsers.passwordWeak };
    log("Could not change the password:", changed.error);
    return { error: az.common.failed };
  }
  // After the change, so nobody can sign in again with the old password in between.
  const revoked = await admin.rpc("revoke_sessions", { target_id: id });
  if (revoked.error) {
    log(`Sessions of ${id} survived a password reset:`, revoked.error);
    return { error: azUsers.revokeFailed };
  }
  return { ok: azUsers.passwordChanged };
}

export async function deactivateUser(id: string): Promise<FormState> {
  const { db, error } = await guardAccount(id);
  if (!db) return { error };

  const admin = createAdminClient();
  // Every step only takes access away, so each runs even if an earlier one failed.
  const profile = await admin.from("profiles").update({ is_active: false }).eq("id", id);
  const ban = await admin.auth.admin.updateUserById(id, { ban_duration: BAN });
  const revoked = await admin.rpc("revoke_sessions", { target_id: id });
  refresh();

  const failures = [profile.error, ban.error, revoked.error].filter((e) => e !== null);
  if (failures.length > 0) {
    log(`Deactivation of ${id} is incomplete:`, ...failures);
    return { error: azUsers.deactivateFailed };
  }
  return { ok: azUsers.deactivated };
}

export async function reactivateUser(id: string): Promise<FormState> {
  const { db, error } = await guardAccount(id);
  if (!db) return { error };

  const admin = createAdminClient();
  // In this order a failure stops before access comes back. Sessions go first: any that
  // survived a half-finished deactivation must not return with the account.
  const steps = [
    () => admin.rpc("revoke_sessions", { target_id: id }),
    () => admin.auth.admin.updateUserById(id, { ban_duration: "none" }),
    () => admin.from("profiles").update({ is_active: true }).eq("id", id),
  ];
  for (const step of steps) {
    const result = await step();
    if (result.error) {
      log(`Reactivation of ${id} failed:`, result.error);
      refresh();
      return { error: azUsers.activateFailed };
    }
  }
  refresh();
  return { ok: azUsers.activated };
}
```

## `app/admin/users/new/page.tsx`

```tsx
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azUsers } from "@/lib/i18n/az-users";
import { createClient } from "@/lib/supabase/server";
import { assignableRoles } from "../account";
import { createUser } from "../actions";

export default async function NewUserPage() {
  await requirePermission("users.create");
  const roles = await assignableRoles(await createClient());

  return (
    <>
      <div className="page-head">
        <h1>{azUsers.newTitle}</h1>
        <Link href="/admin/users">{az.common.back}</Link>
      </div>
      <div className="card">
        <ActionForm action={createUser} submitLabel={az.common.add}>
          <label>
            {azUsers.fullName}
            <input name="full_name" autoComplete="off" required />
          </label>
          <label>
            {azUsers.role}
            <select name="role_id" defaultValue="" required>
              <option value="" disabled>
                {azUsers.chooseRole}
              </option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name} ({role.byPhone ? azUsers.byPhone : azUsers.byEmail})
                </option>
              ))}
            </select>
          </label>
          <p className="muted">{azUsers.createHint}</p>
          <label>
            {azUsers.email}
            <input name="email" type="email" autoComplete="off" />
          </label>
          <label>
            {azUsers.phone}
            <input name="phone" type="tel" autoComplete="off" />
          </label>
          <label>
            {azUsers.password}
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
            <span className="muted">{azUsers.passwordHint}</span>
          </label>
        </ActionForm>
      </div>
    </>
  );
}
```

## `app/admin/users/page.tsx`

```tsx
import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azUsers } from "@/lib/i18n/az-users";
import { createAdminClient } from "@/lib/supabase/admin";
import { selectAll } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import { isPhoneLogin } from "./account";

/** Auth e-mail of every account. Only for a caller whose permission was checked. */
async function authEmails() {
  const admin = createAdminClient();
  const emails = new Map<string, string>();
  // Until an empty page: the client's own nextPage is wrong past page 9.
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error("Could not read the accounts", { cause: error });
    if (data.users.length === 0) return emails;
    for (const account of data.users) emails.set(account.id, account.email ?? "");
  }
}

function loginText(email: string | undefined) {
  if (!email) return "—";
  return isPhoneLogin(email)
    ? `${azUsers.phone}: +${email.split("@")[0]}`
    : `${azUsers.email}: ${email}`;
}

export default async function UsersPage() {
  const user = await requirePermission("users.view");
  const db = await createClient();
  const [people, emails] = await Promise.all([
    selectAll((from, to) =>
      db
        .from("profiles")
        .select("id, full_name, is_active, roles(name)")
        .is("deleted_at", null)
        .order("full_name")
        .order("id")
        .range(from, to),
    ),
    authEmails(),
  ]);

  const editable = new Set<string>();
  if (user.permissions.has("users.edit")) {
    await Promise.all(
      people.map(async ({ id }) => {
        const { data, error } = await db.rpc("can_manage_user", { target_id: id });
        if (error) throw new Error("Could not check the account", { cause: error });
        if (data === true) editable.add(id);
      }),
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>{azUsers.title}</h1>
        {user.permissions.has("users.create") && (
          <Link href="/admin/users/new" className="button">
            {azUsers.newTitle}
          </Link>
        )}
      </div>
      {people.length === 0 ? (
        <p className="muted">{az.common.empty}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{azUsers.fullName}</th>
                <th>{azUsers.login}</th>
                <th>{azUsers.role}</th>
                <th>{azUsers.status}</th>
                <th>{az.common.actions}</th>
              </tr>
            </thead>
            <tbody>
              {people.map((person) => (
                <tr key={person.id}>
                  <td>{person.full_name}</td>
                  <td>{loginText(emails.get(person.id))}</td>
                  <td>{person.roles.name}</td>
                  <td>
                    <span className="badge">
                      {person.is_active ? azUsers.active : azUsers.inactive}
                    </span>
                  </td>
                  <td>
                    {editable.has(person.id) && (
                      <Link className="button secondary small" href={`/admin/users/${person.id}`}>
                        {az.common.edit}
                      </Link>
                    )}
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
```

## `app/reports/layout.tsx`

```tsx
export { PanelShell as default } from "@/components/panel-shell";
```

## `app/reports/page.tsx`

```tsx
import { SectionPlaceholder } from "@/components/section-placeholder";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";

export default async function ReportsPage() {
  await requirePermission("reports.view");
  return <SectionPlaceholder title={az.sections.reports} />;
}
```

## `components/empty-state.tsx`

```tsx
import type { ReactNode } from "react";

export function EmptyState({
  icon = "📭",
  title,
  text,
  action,
}: {
  icon?: string;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty" role="status">
      <div className="empty__icon" aria-hidden>{icon}</div>
      <p className="empty__title">{title}</p>
      {text && <p className="empty__text">{text}</p>}
      {action}
    </div>
  );
}
```

## `components/page-header.tsx`

```tsx
import type { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted" style={{ margin: "4px 0 0" }}>{subtitle}</p>}
      </div>
      {actions && <div className="page-head__actions">{actions}</div>}
    </div>
  );
}
```

## `components/section-placeholder.tsx`

```tsx
import { az } from "@/lib/i18n/az";

export function SectionPlaceholder({ title }: { title: string }) {
  return (
    <>
      <div className="page-head">
        <h1>{title}</h1>
      </div>
      <div className="card">
        <p className="muted">{az.sections.comingSoon}</p>
      </div>
    </>
  );
}
```

## `lib/i18n/az-directory.ts`

```ts
// Text of the stores and fridges sections.
export const azDirectory = {
  printQr: "QR çap et",
  customers: {
    add: "Yeni mağaza",
    editTitle: "Mağazanı redaktə et",
    name: "Mağaza adı",
    address: "Ünvan",
    phone: "Telefon",
    lat: "Enlik (lat)",
    lng: "Uzunluq (lng)",
    fridges: "Soyuducular",
    search: "Ad, ünvan və ya telefon",
    archiveConfirm: "Mağaza arxivə göndərilsin?",
    nameRequired: "Mağaza adını yazın.",
    addressRequired: "Ünvanı yazın.",
    coordinatesBoth: "Enlik və uzunluğu birlikdə yazın və ya hər ikisini boş saxlayın.",
    coordinatesInvalid:
      "Koordinatlar yanlışdır. Enlik -90 ilə 90, uzunluq -180 ilə 180 arasında olmalıdır.",
    hasFridges:
      "Mağazada arxivdə olmayan soyuducular var. Əvvəlcə onları arxivə göndərin və ya başqa mağazaya köçürün.",
  },
  equipment: {
    add: "Yeni soyuducu",
    editTitle: "Soyuducunu redaktə et",
    all: "Bütün soyuducular",
    code: "Kod",
    model: "Model",
    serial: "Seriya nömrəsi",
    store: "Mağaza",
    chooseStore: "Mağazanı seçin",
    search: "Kod, model, seriya və ya mağaza",
    codeNote: "Kod avtomatik veriləcək.",
    archiveConfirm: "Soyuducu arxivə göndərilsin?",
    storeRequired: "Arxivdə olmayan mağaza seçin.",
    hasOpenTicket:
      "Soyuducunun açıq sifarişi var. Əvvəlcə sifariş bağlanmalı və ya ləğv edilməlidir.",
    storeArchived: "Soyuducunun mağazası arxivdədir. Əvvəlcə mağazanı arxivdən qaytarın.",
  },
} as const;
```

## `lib/i18n/az-users.ts`

```ts
// Text of the admin "users" section. Shared strings are in az.common.
export const azUsers = {
  title: "İstifadəçilər",
  newTitle: "Yeni istifadəçi",
  fullName: "Ad və soyad",
  role: "Rol",
  chooseRole: "Rol seçin",
  email: "E-poçt",
  phone: "Telefon",
  loginPhone: "Telefon (giriş üçün)",
  contactPhone: "Əlaqə telefonu",
  password: "Parol",
  newPassword: "Yeni parol",
  passwordHint: "Ən azı 8 simvol.",
  byPhone: "telefonla giriş",
  byEmail: "e-poçtla giriş",
  createHint:
    "Telefonla giriş edən rol üçün telefon, e-poçtla giriş edən rol üçün e-poçt məcburidir.",
  login: "Giriş",
  status: "Status",
  active: "Aktiv",
  inactive: "Deaktiv",
  details: "Məlumatlar",
  resetTitle: "Parolu dəyiş",
  resetHint: "İstifadəçi bütün cihazlarda sistemdən çıxarılacaq.",
  resetSubmit: "Parolu dəyiş",
  deactivate: "Deaktiv et",
  deactivateConfirm: "Hesab deaktiv edilsin? İstifadəçi dərhal girişi itirəcək.",
  activate: "Aktivləşdir",

  deactivated: "Hesab deaktiv edildi.",
  activated: "Hesab aktivləşdirildi.",
  passwordChanged: "Parol dəyişdirildi.",

  nameRequired: "Ad və soyadı yazın.",
  roleRequired: "Rol seçin.",
  phoneRequired: "Bu hesab üçün telefon nömrəsi məcburidir.",
  emailInvalid: "Düzgün e-poçt ünvanı yazın.",
  emailTaken: "Bu e-poçt ilə hesab artıq var.",
  phoneTaken: "Bu telefon nömrəsi artıq başqa hesabda istifadə olunur.",
  passwordShort: "Parol ən azı 8 simvol olmalıdır.",
  passwordLong: "Parol çox uzundur (ən çox 72 bayt).",
  passwordWeak: "Parol çox zəifdir. Daha mürəkkəb parol seçin.",
  leftover:
    "Hesab yarımçıq yaradıldı və silinə bilmədi. Eyni məlumatla yenidən yaratmaq üçün sistem administratoruna müraciət edin.",
  loginPhoneFailed:
    "Giriş nömrəsini dəyişmək alınmadı, heç nə dəyişdirilmədi. Nömrə başqa hesabda istifadə oluna bilər.",
  phoneMismatch:
    "Giriş nömrəsi dəyişmədi, amma profil yeniləndi. Köhnə nömrə ilə giriş işləyir. Yenidən yadda saxlayın.",
  deactivateFailed:
    "Deaktivasiya tam başa çatmadı. Hesabın vəziyyətini yoxlayın və yenidən cəhd edin.",
  activateFailed: "Aktivləşdirmə tam başa çatmadı. Yenidən cəhd edin.",
  revokeFailed:
    "Parol dəyişdirildi, amma açıq sessiyalar bağlanmadı. Parolu yenidən dəyişin.",
} as const;
```

## `tests/unit/directory.test.ts`

```ts
import { beforeEach, describe, expect, test, vi } from "vitest";
import EditCustomerPage from "@/app/admin/customers/[id]/page";
import {
  archiveCustomer,
  createCustomer,
  restoreCustomer,
  updateCustomer,
} from "@/app/admin/customers/actions";
import { matches } from "@/app/admin/customers/matches";
import NewCustomerPage from "@/app/admin/customers/new/page";
import CustomersPage from "@/app/admin/customers/page";
import EditEquipmentPage from "@/app/admin/equipment/[id]/page";
import {
  archiveEquipment,
  createEquipment,
  restoreEquipment,
  updateEquipment,
} from "@/app/admin/equipment/actions";
import NewEquipmentPage from "@/app/admin/equipment/new/page";
import EquipmentPage from "@/app/admin/equipment/page";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az-directory";
import { PERMISSIONS, type Permission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

type Call = [method: string, ...args: unknown[]];
interface Query {
  table: string;
  calls: Call[];
}

const ID = "c0000000-0000-4000-8000-000000000001";
const OWNER = "d0000000-0000-4000-8000-000000000001";

/** Table queries are recorded and answered, in order, with the given responses. */
function use(permissions: readonly Permission[], ...responses: unknown[]) {
  const queries: Query[] = [];
  const query = (table: string) => {
    // Reading the signed-in user's profile is not one of the recorded queries.
    if (table === "profiles") {
      const data = { full_name: "Test", phone: null, is_active: true, deleted_at: null };
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data }) }) }) };
    }
    const record: Query = { table, calls: [] };
    queries.push(record);
    const response = { data: responses[queries.length - 1] ?? null, error: null };
    const builder: object = new Proxy(
      {},
      {
        get: (_, method: string) =>
          method === "then"
            ? (resolve: (value: unknown) => void) => resolve(response)
            : (...args: unknown[]) => {
                record.calls.push([method, ...args]);
                return builder;
              },
      },
    );
    return builder;
  };
  vi.mocked(createClient).mockResolvedValue({
    auth: { getUser: async () => ({ data: { user: { id: "user-1" } }, error: null }) },
    rpc: async () => ({ data: permissions, error: null }),
    from: query,
  } as never);
  return queries;
}

const written = (queries: Query[]) =>
  queries.flatMap((q) =>
    q.calls
      .filter(([method]) => ["insert", "update", "upsert", "delete"].includes(method))
      .map(([method, values]) => ({ table: q.table, method, values })),
  );

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

const STORE = { name: "Market", address: "Bakı" };
const FRIDGE = { customer_id: ID };
const NOT_FOUND = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };
const redirectTo = (path: string) => ({ digest: expect.stringContaining(`;${path};`) });
const without = (permission: Permission) => PERMISSIONS.filter((p) => p !== permission);

beforeEach(() => {
  vi.mocked(createClient).mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const params = Promise.resolve({ id: ID });
const searchParams = Promise.resolve({});

const GUARDED: [string, Permission, () => Promise<unknown>][] = [
  ["customers list", "customers.view", () => CustomersPage({ searchParams })],
  ["new store page", "customers.create", () => NewCustomerPage()],
  ["edit store page", "customers.edit", () => EditCustomerPage({ params })],
  ["createCustomer", "customers.create", () => createCustomer({}, form(STORE))],
  ["updateCustomer", "customers.edit", () => updateCustomer(ID, {}, form(STORE))],
  ["archiveCustomer", "customers.delete", () => archiveCustomer(ID)],
  ["restoreCustomer", "customers.delete", () => restoreCustomer(ID)],
  ["fridge list", "equipment.view", () => EquipmentPage({ searchParams })],
  ["new fridge page", "equipment.create", () => NewEquipmentPage({ searchParams })],
  ["edit fridge page", "equipment.edit", () => EditEquipmentPage({ params })],
  ["createEquipment", "equipment.create", () => createEquipment({}, form(FRIDGE))],
  ["updateEquipment", "equipment.edit", () => updateEquipment(ID, {}, form(FRIDGE))],
  ["archiveEquipment", "equipment.delete", () => archiveEquipment(ID)],
  ["restoreEquipment", "equipment.delete", () => restoreEquipment(ID)],
];

test.each(GUARDED)("%s is a 404 without %s and touches no table", async (_, permission, run) => {
  const queries = use(without(permission));
  await expect(run()).rejects.toMatchObject(NOT_FOUND);
  expect(queries).toEqual([]);
});

test.each([
  ["updateCustomer", () => updateCustomer("x", {}, form(STORE))],
  ["archiveCustomer", () => archiveCustomer("x")],
  ["restoreCustomer", () => restoreCustomer("x")],
  ["updateEquipment", () => updateEquipment("x", {}, form(FRIDGE))],
  ["archiveEquipment", () => archiveEquipment("x")],
  ["restoreEquipment", () => restoreEquipment("x")],
])("%s refuses an id that is not a uuid", async (_, run) => {
  const queries = use(PERMISSIONS);
  await expect(run()).resolves.toEqual({ error: az.common.failed });
  expect(queries).toEqual([]);
});

describe("store input", () => {
  const text = azDirectory.customers;

  test.each([
    [{ name: "  " }, text.nameRequired],
    [{ address: "" }, text.addressRequired],
    [{ phone: "12345" }, az.common.invalidPhone],
    [{ lat: "40.4" }, text.coordinatesBoth],
    [{ lng: "49.8" }, text.coordinatesBoth],
    [{ lat: "90.1", lng: "49" }, text.coordinatesInvalid],
    [{ lat: "40", lng: "-180.5" }, text.coordinatesInvalid],
    [{ lat: "north", lng: "49" }, text.coordinatesInvalid],
    [{ lat: "40", lng: "1e1" }, text.coordinatesInvalid],
  ])("rejects %o", async (fields, error) => {
    const queries = use(PERMISSIONS);
    await expect(createCustomer({}, form({ ...STORE, ...fields }))).resolves.toEqual({ error });
    await expect(updateCustomer(ID, {}, form({ ...STORE, ...fields }))).resolves.toEqual({ error });
    expect(queries).toEqual([]);
  });

  test("is normalised, and only the editable columns are written", async () => {
    const queries = use(PERMISSIONS);
    const data = form({
      name: " Market ",
      address: "Bakı",
      phone: "012 555 00 01",
      lat: "40,4093",
      lng: "49.8671",
      id: "forged",
      deleted_at: "2026-01-01",
    });
    await expect(createCustomer({}, data)).rejects.toMatchObject(redirectTo("/admin/customers"));
    expect(written(queries)).toEqual([
      {
        table: "customers",
        method: "insert",
        values: { ...STORE, phone: "+994125550001", lat: 40.4093, lng: 49.8671 },
      },
    ]);
  });

  test("keeps the optional fields empty", async () => {
    const queries = use(PERMISSIONS, [{ id: ID }]);
    await expect(updateCustomer(ID, {}, form(STORE))).resolves.toEqual({ ok: az.common.saved });
    expect(written(queries)[0].values).toEqual({ ...STORE, phone: null, lat: null, lng: null });
  });
});

test.each([
  ["updateCustomer", [[]], () => updateCustomer(ID, {}, form(STORE))],
  ["archiveCustomer", [[], []], () => archiveCustomer(ID)],
  ["restoreCustomer", [[]], () => restoreCustomer(ID)],
  ["updateEquipment", [{ id: ID }, []], () => updateEquipment(ID, {}, form(FRIDGE))],
  ["archiveEquipment", [[]], () => archiveEquipment(ID)],
  ["restoreEquipment", [{ customers: { deleted_at: null } }, []], () => restoreEquipment(ID)],
])("%s reports a failure when no row was changed", async (_, responses, run) => {
  use(PERMISSIONS, ...responses);
  await expect(run()).resolves.toEqual({ error: az.common.failed });
});

describe("archive rules", () => {
  test("a store with fridges that are not archived stays", async () => {
    const queries = use(PERMISSIONS, [{ id: "fridge" }]);
    await expect(archiveCustomer(ID)).resolves.toEqual({
      error: azDirectory.customers.hasFridges,
    });
    expect(queries[0].calls).toContainEqual(["is", "deleted_at", null]);
    expect(written(queries)).toEqual([]);
  });

  test("a store without them is archived", async () => {
    const queries = use(PERMISSIONS, [], [{ id: ID }]);
    await expect(archiveCustomer(ID)).resolves.toEqual({});
    expect(written(queries)).toEqual([
      { table: "customers", method: "update", values: { deleted_at: expect.any(String) } },
    ]);
  });

  test("a store is not archived by someone who cannot see its fridges", async () => {
    const queries = use(without("equipment.view"));
    await expect(archiveCustomer(ID)).resolves.toEqual({ error: az.common.denied });
    expect(queries).toEqual([]);
  });

  test.each([
    [{ deleted_at: "2026-01-01T00:00:00Z" }, azDirectory.equipment.storeArchived],
    [null, az.common.denied],
  ])("a fridge is not restored when its store reads as %o", async (customers, error) => {
    const queries = use(PERMISSIONS, { customers });
    await expect(restoreEquipment(ID)).resolves.toEqual({ error });
    expect(written(queries)).toEqual([]);
  });

  test("a fridge of a current store is restored", async () => {
    const queries = use(PERMISSIONS, { customers: { deleted_at: null } }, [{ id: ID }]);
    await expect(restoreEquipment(ID)).resolves.toEqual({});
    expect(written(queries)[0].values).toEqual({ deleted_at: null });
  });
});

describe("fridge input", () => {
  const error = azDirectory.equipment.storeRequired;
  const forged = { code: "AZ-999999", qr_token: "chosen", owner_company_id: "forged" };

  test.each(["", "not-a-uuid"])("needs a store (%o)", async (customer_id) => {
    const queries = use(PERMISSIONS);
    await expect(createEquipment({}, form({ customer_id }))).resolves.toEqual({ error });
    await expect(updateEquipment(ID, {}, form({ customer_id }))).resolves.toEqual({ error });
    expect(queries).toEqual([]);
  });

  test("is not put into an archived or unknown store", async () => {
    // The store query filters on deleted_at, so an archived store is simply not returned.
    const created = use(PERMISSIONS, null);
    await expect(createEquipment({}, form(FRIDGE))).resolves.toEqual({ error });
    expect(created[0].calls).toContainEqual(["is", "deleted_at", null]);
    expect(written(created)).toEqual([]);

    const moved = use(PERMISSIONS, null);
    await expect(updateEquipment(ID, {}, form(FRIDGE))).resolves.toEqual({ error });
    expect(written(moved)).toEqual([]);
  });

  test("is added with the owner company; code and qr_token are left to the database", async () => {
    const queries = use(PERMISSIONS, { id: ID }, { id: OWNER });
    const data = form({ ...FRIDGE, ...forged, model: " FV 400 ", serial_number: "" });
    await expect(createEquipment({}, data)).rejects.toMatchObject(
      redirectTo(`/admin/equipment?customer=${ID}`),
    );
    expect(written(queries)).toEqual([
      {
        table: "equipment",
        method: "insert",
        values: { ...FRIDGE, model: "FV 400", serial_number: null, owner_company_id: OWNER },
      },
    ]);
  });

  test("an edit changes only the store, model and serial number", async () => {
    const queries = use(PERMISSIONS, { id: ID }, [{ id: ID }]);
    await expect(updateEquipment(ID, {}, form({ ...FRIDGE, ...forged }))).resolves.toEqual({
      ok: az.common.saved,
    });
    expect(written(queries)[0].values).toEqual({ ...FRIDGE, model: null, serial_number: null });
  });
});

test.each([
  ["", "Anything", true],
  ["nərim", "Nərimanov Market", true],
  ["klimasan", "KLIMASAN D 372", true],
  ["İşıq", "işıq", true],
  ["yasamal", "Nərimanov Market", false],
])("search %o in %o", (query, value, expected) => {
  expect(matches(query, null, value)).toBe(expected);
});
```

## `tests/unit/users.test.ts`

```ts
// The users section writes with the service_role client, so its own checks are the guard.
import { AuthApiError } from "@supabase/supabase-js";
import { beforeEach, describe, expect, test, vi } from "vitest";
import EditUserPage from "@/app/admin/users/[id]/page";
import {
  createUser,
  deactivateUser,
  reactivateUser,
  resetPassword,
  updateUser,
} from "@/app/admin/users/actions";
import NewUserPage from "@/app/admin/users/new/page";
import UsersPage from "@/app/admin/users/page";
import { azUsers } from "@/lib/i18n/az-users";
import { az } from "@/lib/i18n/az";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const ACTOR = "a0000000-0000-4000-8000-000000000001";
const TARGET = "a0000000-0000-4000-8000-000000000002";
const DISPATCHER = "d0000000-0000-4000-8000-000000000001";
const TECHNICIAN = "d0000000-0000-4000-8000-000000000002";
const PHONE_EMAIL = "994500000009@phone.qrservis.local";
const ALL = ["users.view", "users.create", "users.edit"];

const NOT_FOUND = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };
const TO_LIST = { digest: expect.stringContaining(";/admin/users;") };

type Answer = { data?: unknown; error: unknown };
const yes: Answer = { data: true, error: null };
const no: Answer = { data: false, error: null };
const broken: Answer = { data: null, error: { message: "db down" } };

/** The signed-in user's client: session, permissions and the database's yes/no functions. */
function userClient({ permissions = ALL, manageUser = yes, manageRole = yes } = {}) {
  const rpc = vi.fn<(name: string, args?: unknown) => Promise<Answer>>(async (name) => {
    if (name === "my_permissions") return { data: permissions, error: null };
    return name === "can_manage_user" ? manageUser : manageRole;
  });
  const from = (table: string) => {
    const filters: Record<string, string> = {};
    const query = {
      select: () => query,
      eq: (column: string, value: string) => {
        filters[column] = value;
        return query;
      },
      maybeSingle: async () => ({
        data: { full_name: "Actor", phone: null, is_active: true, deleted_at: null },
        error: null,
      }),
      then: (resolve: (answer: Answer) => void) => {
        expect(table).toBe("role_permissions");
        const works = filters.role_id === TECHNICIAN;
        resolve({ data: works ? [{ permission_key: "tickets.work" }] : [], error: null });
      },
    };
    return query;
  };
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: ACTOR } }, error: null }) },
    rpc,
    from,
  };
  vi.mocked(createClient).mockResolvedValue(client as never);
  return client;
}

/** The service_role client. Everything that changes something is recorded in `writes`. */
function adminClient({
  email = "target@example.test",
  profile = {} as Record<string, unknown>,
  /** Errors by write name; a list is consumed one call at a time. */
  fail = {} as Record<string, unknown>,
} = {}) {
  const writes: [string, unknown?][] = [];
  const write = (name: string, args: unknown, data: unknown = null) => {
    writes.push([name, args]);
    const planned = fail[name];
    const error = (Array.isArray(planned) ? planned.shift() : planned) ?? null;
    return Promise.resolve({ data: error ? { user: null } : data, error });
  };
  const row = {
    full_name: "Target",
    phone: null,
    role_id: DISPATCHER,
    is_active: true,
    ...profile,
  };
  const client = {
    auth: {
      admin: {
        getUserById: vi.fn(async () => ({ data: { user: { id: TARGET, email } }, error: null })),
        createUser: (args: unknown) => write("createUser", args, { user: { id: TARGET } }),
        deleteUser: (id: string) => write("deleteUser", id),
        updateUserById: (_id: string, args: Record<string, unknown>) =>
          write(Object.keys(args)[0], args),
      },
    },
    rpc: (name: string, args: unknown) => write(name, args),
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: row, error: null }) }) }),
      insert: (values: unknown) => write("insert", values),
      update: (values: unknown) => ({ eq: () => write("update", values) }),
    }),
  };
  vi.mocked(createAdminClient).mockReturnValue(client as never);
  return { client, writes, names: () => writes.map(([name]) => name) };
}

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

const PASSWORD = "secret-pass-1";
const newDispatcher = {
  full_name: "New Person",
  role_id: DISPATCHER,
  email: "New@Example.test",
  phone: "",
  password: PASSWORD,
};
const newTechnician = { ...newDispatcher, role_id: TECHNICIAN, email: "", phone: "050 000 00 09" };
const edit = { full_name: "Renamed", role_id: DISPATCHER, phone: "" };

const create = (fields: Record<string, string> = newDispatcher) => createUser({}, form(fields));
const update = (fields: Record<string, string> = edit) => updateUser(TARGET, {}, form(fields));
const reset = (password = PASSWORD) => resetPassword(TARGET, {}, form({ password }));

const CHANGES = [
  ["updateUser", () => update()],
  ["resetPassword", () => reset()],
  ["deactivateUser", () => deactivateUser(TARGET)],
  ["reactivateUser", () => reactivateUser(TARGET)],
] as const;

let logged: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.mocked(createClient).mockReset();
  vi.mocked(createAdminClient).mockReset();
  logged = vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("without the permission", () => {
  const actions: [string, string, () => Promise<unknown>][] = [
    ["createUser", "users.create", () => create()],
    ...CHANGES.map(([name, run]): (typeof actions)[number] => [name, "users.edit", run]),
  ];
  test.each(actions)("%s is a 404 without %s", async (_, needed, run) => {
    userClient({ permissions: ALL.filter((p) => p !== needed) });
    await expect(run()).rejects.toMatchObject(NOT_FOUND);
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  test.each([
    ["list", "users.view", () => UsersPage()],
    ["new", "users.create", () => NewUserPage()],
    ["edit", "users.edit", () => EditUserPage({ params: Promise.resolve({ id: TARGET }) })],
  ])("the %s page is a 404 without %s", async (_, needed, render) => {
    userClient({ permissions: ALL.filter((p) => p !== needed) });
    await expect(render()).rejects.toMatchObject(NOT_FOUND);
    expect(createAdminClient).not.toHaveBeenCalled();
  });
});

describe("when the database says no", () => {
  test.each(CHANGES)("%s refuses a user it may not manage", async (_, run) => {
    const db = userClient({ manageUser: no });
    await expect(run()).resolves.toEqual({ error: az.common.denied });
    expect(db.rpc).toHaveBeenCalledWith("can_manage_user", { target_id: TARGET });
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  test.each(CHANGES)("%s treats a failed check as a refusal", async (_, run) => {
    userClient({ manageUser: broken });
    await expect(run()).resolves.toEqual({ error: az.common.failed });
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  test("the edit page of a user that may not be managed is a 404", async () => {
    userClient({ manageUser: no });
    await expect(EditUserPage({ params: Promise.resolve({ id: TARGET }) })).rejects.toMatchObject(
      NOT_FOUND,
    );
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  test.each([
    [no, az.common.denied],
    [broken, az.common.failed],
  ])("createUser refuses a role it may not give (%o)", async (manageRole, error) => {
    const db = userClient({ manageRole });
    await expect(create()).resolves.toEqual({ error });
    expect(db.rpc).toHaveBeenCalledWith("can_manage_role", { target_role_id: DISPATCHER });
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  test.each([
    [no, az.common.denied],
    [broken, az.common.failed],
  ])("updateUser writes nothing for a role it may not give (%o)", async (manageRole, error) => {
    userClient({ manageRole });
    const admin = adminClient();
    await expect(update({ ...edit, role_id: TECHNICIAN })).resolves.toEqual({ error });
    expect(admin.writes).toEqual([]);
  });

  test("an id that is not a uuid is refused", async () => {
    userClient();
    await expect(deactivateUser("nope")).resolves.toEqual({ error: az.common.denied });
    expect(createAdminClient).not.toHaveBeenCalled();
  });
});

describe("createUser", () => {
  test("creates an e-mail login with its profile", async () => {
    userClient();
    const admin = adminClient();
    await expect(create()).rejects.toMatchObject(TO_LIST);
    expect(admin.writes).toEqual([
      ["createUser", { email: "new@example.test", password: PASSWORD, email_confirm: true }],
      ["insert", { id: TARGET, full_name: "New Person", phone: null, role_id: DISPATCHER }],
    ]);
  });

  test("gives a technician a phone login and a normalised phone", async () => {
    userClient();
    const admin = adminClient();
    await expect(create(newTechnician)).rejects.toMatchObject(TO_LIST);
    expect(admin.writes[0][1]).toMatchObject({ email: PHONE_EMAIL });
    expect(admin.writes[1][1]).toMatchObject({ phone: "+994500000009" });
  });

  test.each([
    ["a technician without a phone", { ...newTechnician, phone: "" }, azUsers.phoneRequired],
    ["no e-mail", { ...newDispatcher, email: "" }, azUsers.emailInvalid],
    ["a number as the e-mail", { ...newDispatcher, email: "0500000009" }, azUsers.emailInvalid],
    ["the internal domain", { ...newDispatcher, email: PHONE_EMAIL }, azUsers.emailInvalid],
    ["a bad phone", { ...newDispatcher, phone: "123" }, az.common.invalidPhone],
    ["a short password", { ...newDispatcher, password: "1234567" }, azUsers.passwordShort],
    ["a long password", { ...newDispatcher, password: "ə".repeat(37) }, azUsers.passwordLong],
  ])("refuses %s", async (_, fields, error) => {
    userClient();
    await expect(create(fields)).resolves.toEqual({ error });
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  test.each([
    [newDispatcher, azUsers.emailTaken],
    [newTechnician, azUsers.phoneTaken],
  ])("names the duplicate login", async (fields, error) => {
    userClient();
    const admin = adminClient({ fail: { createUser: new AuthApiError("x", 422, "email_exists") } });
    await expect(create(fields)).resolves.toEqual({ error });
    expect(admin.names()).toEqual(["createUser"]);
  });

  test.each([
    [{ code: "23505", message: "duplicate" }, azUsers.phoneTaken],
    [{ code: "XX000", message: "boom" }, az.common.failed],
  ])("removes the Auth user when the profile cannot be created (%o)", async (insert, error) => {
    userClient();
    const admin = adminClient({ fail: { insert } });
    await expect(create()).resolves.toEqual({ error });
    expect(admin.writes.at(-1)).toEqual(["deleteUser", TARGET]);
  });

  test("says so when the Auth user cannot be removed either", async () => {
    userClient();
    adminClient({ fail: { insert: { message: "boom" }, deleteUser: { message: "boom" } } });
    await expect(create()).resolves.toEqual({ error: azUsers.leftover });
    expect(JSON.stringify(logged.mock.calls)).not.toContain(PASSWORD);
  });
});

describe("updateUser", () => {
  const technician = {
    email: PHONE_EMAIL,
    profile: { phone: "+994500000009", role_id: TECHNICIAN },
  };
  const moved = { full_name: "Renamed", role_id: TECHNICIAN, phone: "050 000 00 08" };

  test("moves the login together with the phone", async () => {
    userClient();
    const admin = adminClient(technician);
    await expect(update(moved)).resolves.toEqual({ ok: az.common.saved });
    expect(admin.writes).toEqual([
      ["update", { full_name: "Renamed", phone: "+994500000008", role_id: TECHNICIAN }],
      ["email", { email: "994500000008@phone.qrservis.local", email_confirm: true }],
    ]);
  });

  test("puts the profile back when the login cannot be moved", async () => {
    userClient();
    const admin = adminClient({ ...technician, fail: { email: { message: "boom" } } });
    await expect(update(moved)).resolves.toEqual({ error: azUsers.loginPhoneFailed });
    expect(admin.writes.at(-1)).toEqual(["update", expect.objectContaining(technician.profile)]);
  });

  test("says so when the profile cannot be put back", async () => {
    userClient();
    adminClient({
      ...technician,
      fail: { email: { message: "boom" }, update: [null, { message: "boom" }] },
    });
    await expect(update(moved)).resolves.toEqual({ error: azUsers.phoneMismatch });
  });

  test("leaves the login alone when the phone is taken", async () => {
    userClient();
    const admin = adminClient({ ...technician, fail: { update: { code: "23505", message: "" } } });
    await expect(update(moved)).resolves.toEqual({ error: azUsers.phoneTaken });
    expect(admin.names()).toEqual(["update"]);
  });

  test("keeps the login method of an e-mail account that gets a phone", async () => {
    userClient();
    const admin = adminClient();
    await expect(update(moved)).resolves.toEqual({ ok: az.common.saved });
    expect(admin.names()).toEqual(["update"]);
  });

  test.each([
    ["a role with tickets.work", {}, { ...edit, role_id: TECHNICIAN }],
    ["a phone login", technician, edit],
  ])("requires a phone for %s", async (_, account, fields) => {
    userClient();
    const admin = adminClient(account);
    await expect(update(fields)).resolves.toEqual({ error: azUsers.phoneRequired });
    expect(admin.writes).toEqual([]);
  });

  test("does not ask about a role that does not change", async () => {
    const db = userClient({ manageRole: no });
    adminClient();
    await expect(update()).resolves.toEqual({ ok: az.common.saved });
    expect(db.rpc).not.toHaveBeenCalledWith("can_manage_role", expect.anything());
  });
});

describe("deactivate, reactivate, reset", () => {
  const failure = { message: "boom" };

  test("deactivate switches the profile off, bans and revokes", async () => {
    userClient();
    const admin = adminClient();
    await expect(deactivateUser(TARGET)).resolves.toEqual({ ok: azUsers.deactivated });
    expect(admin.writes).toEqual([
      ["update", { is_active: false }],
      ["ban_duration", { ban_duration: "876000h" }],
      ["revoke_sessions", { target_id: TARGET }],
    ]);
  });

  test.each(["update", "ban_duration", "revoke_sessions"])(
    "deactivate still does the other steps and reports when %s fails",
    async (step) => {
      userClient();
      const admin = adminClient({ fail: { [step]: failure } });
      await expect(deactivateUser(TARGET)).resolves.toEqual({ error: azUsers.deactivateFailed });
      expect(admin.names()).toEqual(["update", "ban_duration", "revoke_sessions"]);
      expect(logged).toHaveBeenCalled();
    },
  );

  test("reactivate revokes old sessions, lifts the ban, then switches on", async () => {
    userClient();
    const admin = adminClient();
    await expect(reactivateUser(TARGET)).resolves.toEqual({ ok: azUsers.activated });
    expect(admin.writes).toEqual([
      ["revoke_sessions", { target_id: TARGET }],
      ["ban_duration", { ban_duration: "none" }],
      ["update", { is_active: true }],
    ]);
  });

  test.each([
    ["revoke_sessions", ["revoke_sessions"]],
    ["ban_duration", ["revoke_sessions", "ban_duration"]],
  ])("reactivate stops when %s fails", async (step, done) => {
    userClient();
    const admin = adminClient({ fail: { [step]: failure } });
    await expect(reactivateUser(TARGET)).resolves.toEqual({ error: azUsers.activateFailed });
    expect(admin.names()).toEqual(done);
  });

  test("reset sets the password and then revokes the sessions", async () => {
    userClient();
    const admin = adminClient();
    await expect(reset()).resolves.toEqual({ ok: azUsers.passwordChanged });
    expect(admin.writes).toEqual([
      ["password", { password: PASSWORD }],
      ["revoke_sessions", { target_id: TARGET }],
    ]);
  });

  test("reset reports sessions it could not revoke, without logging the password", async () => {
    userClient();
    adminClient({ fail: { revoke_sessions: failure } });
    await expect(reset()).resolves.toEqual({ error: azUsers.revokeFailed });
    expect(logged).toHaveBeenCalled();
    expect(JSON.stringify(logged.mock.calls)).not.toContain(PASSWORD);
  });

  test("reset reports a password that was not changed", async () => {
    userClient();
    const admin = adminClient({ fail: { password: failure } });
    await expect(reset()).resolves.toEqual({ error: az.common.failed });
    expect(admin.names()).toEqual(["password"]);
  });

  test("reset refuses a short password", async () => {
    userClient();
    await expect(reset("1234567")).resolves.toEqual({ error: azUsers.passwordShort });
    expect(createAdminClient).not.toHaveBeenCalled();
  });
});
```
