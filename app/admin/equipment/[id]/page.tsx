import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { isUuid } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az/directory";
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
        <Link href={`/admin/equipment?customer=${data.customer_id}`}>{az.common.back}</Link>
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
