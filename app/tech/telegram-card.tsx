import { ActionForm } from "@/components/action-form";
import { azNotifications } from "@/lib/i18n/az/notifications";
import { connectTelegram } from "./actions";
import styles from "./tech.module.css";

/** Whether assignments reach the technician's Telegram, and the button that connects it. */
export function TelegramCard({ connected }: { connected: boolean }) {
  const text = azNotifications.card;
  return (
    <section className={`card ${styles.telegram}`} data-connected={connected}>
      <div className={styles.head}>
        <strong>{text.title}</strong>
        <span className={styles.state}>{connected ? text.connected : text.notConnected}</span>
      </div>
      <p className="muted">{connected ? text.connectedHint : text.hint}</p>
      <ActionForm
        action={connectTelegram}
        submitLabel={connected ? text.reconnect : text.connect}
        buttonClassName={connected ? "secondary small" : undefined}
      />
    </section>
  );
}
