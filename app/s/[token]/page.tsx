import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { az } from "@/lib/i18n/az";
import { createAdminClient } from "@/lib/supabase/admin";

// The page behind the printed QR code. No login: it reads with service_role and may show
// only the equipment code, model and store name. The request form comes in M3.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: az.publicPage.title, robots: { index: false } };

export default async function PublicEquipmentPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[0-9a-f]{32}$/.test(token)) notFound();

  const { data, error } = await createAdminClient()
    .from("equipment")
    .select("code, model, customers!inner(name)")
    .eq("qr_token", token)
    .is("deleted_at", null)
    .is("customers.deleted_at", null)
    .maybeSingle();
  if (error) throw new Error("Could not read the equipment", { cause: error });
  if (!data) notFound();

  return (
    <main className="page">
      <h1>{az.publicPage.title}</h1>
      <dl>
        <dt className="muted">{az.publicPage.equipment}</dt>
        <dd>{data.code}</dd>
        {data.model && (
          <>
            <dt className="muted">{az.publicPage.model}</dt>
            <dd>{data.model}</dd>
          </>
        )}
        <dt className="muted">{az.publicPage.store}</dt>
        <dd>{data.customers.name}</dd>
      </dl>
      <p>{az.publicPage.comingSoon}</p>
    </main>
  );
}
