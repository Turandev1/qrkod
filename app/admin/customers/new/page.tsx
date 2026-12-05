import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az/directory";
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
