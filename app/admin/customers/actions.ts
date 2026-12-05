"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { normalizePhone } from "@/lib/auth/identifier";
import { requirePermission } from "@/lib/auth/session";
import { field, isUuid, type FormState } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az/directory";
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
