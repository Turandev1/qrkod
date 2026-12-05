"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { field, isUuid, type FormState } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az/directory";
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
