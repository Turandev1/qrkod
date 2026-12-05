import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { az } from "@/lib/i18n/az";
import { azRequest } from "@/lib/i18n/az-request";
import { createAdminClient } from "@/lib/supabase/admin";
import { MAX_TEXT } from "@/lib/tickets/perform";
import { OPEN_STATUSES } from "@/lib/tickets/status";
import { isQrToken } from "../qr-token";
import styles from "../request.module.css";
import { RequestForm } from "./request-form";

// The page behind the printed QR code. No login: it reads with service_role and may show
// only the equipment code, model and store name, and whether a request is already open.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: az.publicPage.title, robots: { index: false } };

export default async function PublicEquipmentPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!isQrToken(token)) notFound();

  const db = createAdminClient();
  const { data, error } = await db
    .from("equipment")
    .select("code, model, customers!inner(name)")
    .eq("qr_token", token)
    .is("deleted_at", null)
    .is("customers.deleted_at", null)
    .maybeSingle();
  if (error) throw new Error("Could not read the equipment", { cause: error });
  if (!data) notFound();

  // A count only: nothing about the ticket itself is read.
  const open = await db
    .from("tickets")
    .select("equipment!inner(qr_token)", { count: "exact", head: true })
    .eq("equipment.qr_token", token)
    .in("status", OPEN_STATUSES)
    .is("deleted_at", null);
  if (open.error) throw new Error("Could not read the tickets", { cause: open.error });

  return (
    <main className={`page ${styles.page}`}>
      <h1>{az.publicPage.title}</h1>
      <dl className={styles.equipment}>
        <dt>{az.publicPage.equipment}</dt>
        <dd>{data.code}</dd>
        {data.model && (
          <>
            <dt>{az.publicPage.model}</dt>
            <dd>{data.model}</dd>
          </>
        )}
        <dt>{az.publicPage.store}</dt>
        <dd>{data.customers.name}</dd>
      </dl>
      {open.count ? (
        <p className={styles.notice} role="status">
          {azRequest.errors.already_open}
        </p>
      ) : (
        <RequestForm qrToken={token} maxText={MAX_TEXT} />
      )}
    </main>
  );
}