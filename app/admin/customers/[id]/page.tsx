import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { isUuid } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az/directory";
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
