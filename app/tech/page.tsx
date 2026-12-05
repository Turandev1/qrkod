import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { requirePermission } from "@/lib/auth/session";
import { telegramBotUsername } from "@/lib/env";
import { azTech } from "@/lib/i18n/az/tech";
import { azTickets, formatDateTime } from "@/lib/i18n/az/tickets";
import { createClient } from "@/lib/supabase/server";
import { OPEN_STATUSES } from "@/lib/tickets/status";
import { TelegramCard } from "./telegram-card";
import styles from "./tech.module.css";

const COLUMNS =
  "id, number, status, fault_type, created_at, closed_at, cancelled_at, customers(name, address)";
const FINISHED_LIMIT = 20;

export default async function TechPage() {
  const user = await requirePermission("tickets.work");

  const supabase = await createClient();
  // Filtered here too: someone with tickets.view could read every ticket.
  const mine = () =>
    supabase.from("tickets").select(COLUMNS).eq("technician_id", user.id).is("deleted_at", null);
  // Without a bot there is nothing to connect to.
  const [telegram, open, finished] = await Promise.all([
    telegramBotUsername()
      ? supabase.from("profiles").select("telegram_chat_id").eq("id", user.id).maybeSingle()
      : null,
    // The longest waiting first.
    mine().in("status", OPEN_STATUSES).order("created_at"),
    mine()
      .in("status", ["closed", "cancelled"])
      .order("updated_at", { ascending: false })
      .limit(FINISHED_LIMIT),
  ]);
  const error = open.error ?? finished.error;
  if (error) throw new Error("Could not read the tickets", { cause: error });
  if (telegram?.error) throw new Error("Could not read the profile", { cause: telegram.error });

  const list = (tickets: NonNullable<typeof open.data>) => (
    <ul className={styles.list}>
      {tickets.map((t) => (
        <li key={t.id}>
          <Link href={`/tech/${t.id}`} className={`card ${styles.ticket}`}>
            <span className={styles.head}>
              <strong>
                {azTickets.number} {t.number}
              </strong>
              <StatusBadge status={t.status} />
            </span>
            <strong>{t.customers.name}</strong>
            <span>{t.customers.address}</span>
            <span>{azTickets.faults[t.fault_type]}</span>
            <span className="muted">
              {formatDateTime(t.closed_at ?? t.cancelled_at ?? t.created_at)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={styles.page}>
      <h1>{azTech.title}</h1>
      {telegram && <TelegramCard connected={!!telegram.data?.telegram_chat_id} />}
      <h2>{azTech.open}</h2>
      {open.data?.length ? list(open.data) : <p className="muted">{azTech.noOpen}</p>}
      {!!finished.data?.length && (
        <>
          <h2>{azTech.finished}</h2>
          {list(finished.data)}
        </>
      )}
    </div>
  );
}
