import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { isUuid } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az/directory";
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
        <Link
          href={
            typeof customer === "string" && isUuid(customer)
              ? `/admin/equipment?customer=${customer}`
              : "/admin/equipment"
          }
        >
          {az.common.back}
        </Link>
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
