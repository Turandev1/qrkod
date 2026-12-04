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
