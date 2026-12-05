import Link from "next/link";
import type { ReactNode } from "react";
import { azReports } from "@/lib/i18n/az/reports";
import { azTickets, formatDateTime } from "@/lib/i18n/az/tickets";
import {
  REPEAT_DAYS,
  share,
  type fridgeRows,
  type storeRows,
  type technicianRows,
} from "@/lib/reports/calculate";
import type { Drill } from "@/lib/reports/links";
import styles from "./reports.module.css";

const text = azReports;

type DrillTo = (target: Drill) => string | null;

const time = (ms: number | null) => (ms === null ? text.unknown : text.duration(ms));

const linked = (href: string | null, content: ReactNode) =>
  href ? <Link href={href}>{content}</Link> : content;

function Section({
  title,
  intro,
  note,
  children,
}: {
  title: string;
  intro?: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      {intro && <p className={styles.intro}>{intro}</p>}
      <div className={`table-wrap ${styles.scroll}`} tabIndex={0} role="region" aria-label={title}>
        <table>{children}</table>
      </div>
      {note && <p className={styles.panelNote}>{note}</p>}
    </section>
  );
}

export function StoreTable({
  rows,
  total,
  drill,
}: {
  rows: ReturnType<typeof storeRows>;
  total: number;
  drill: DrillTo;
}) {
  const highest = Math.max(...rows.map((r) => r.total));

  return (
    <Section title={text.byStore}>
      <thead>
        <tr>
          <th>{azTickets.store}</th>
          <th className={styles.shareHead}>{text.requests}</th>
          <th className={styles.num}>{text.open}</th>
          <th className={styles.num}>{text.closed}</th>
          <th className={styles.num}>{text.cancelledShort}</th>
          <th className={styles.num}>{text.avgClose}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <td>{linked(drill({ status: "all", storeId: row.id }), row.name ?? text.unknown)}</td>
            <td>
              <span className={styles.meter}>
                <strong>{row.total}</strong>
                <span className={styles.track} aria-hidden>
                  <span style={{ width: `${(row.total / highest) * 100}%` }} />
                </span>
                <span>{share(row.total, total)}%</span>
              </span>
            </td>
            <td className={styles.num}>{row.open}</td>
            <td className={styles.num}>{row.closed}</td>
            <td className={styles.num}>{row.cancelled}</td>
            <td className={styles.num}>{time(row.closeMs)}</td>
          </tr>
        ))}
      </tbody>
    </Section>
  );
}

export function FridgeTable({
  rows,
  drill,
}: {
  rows: ReturnType<typeof fridgeRows>;
  drill: DrillTo;
}) {
  return (
    <Section
      title={text.byFridge}
      intro={text.repeatSummary(rows.filter((r) => r.repeats > 0).length)}
      note={text.repeatRule(REPEAT_DAYS)}
    >
      <thead>
        <tr>
          <th>{text.code}</th>
          <th>{azTickets.store}</th>
          <th>{text.model}</th>
          <th className={styles.num}>{text.requests}</th>
          <th className={styles.num}>{text.repeats}</th>
          <th className={styles.num}>{text.open}</th>
          <th>{text.lastRequest}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className={row.repeats ? styles.repeat : undefined}>
            <td className={styles.nowrap}>
              {linked(drill({ status: "all", code: row.code }), row.code ?? text.unknown)}
              {row.repeats > 0 && (
                <span className={styles.flag}>
                  <span aria-hidden>⚠</span> {text.repeatFlag}
                </span>
              )}
            </td>
            <td>{row.storeName ?? text.unknown}</td>
            <td>{row.model ?? text.unknown}</td>
            <td className={styles.num}>{row.total}</td>
            <td className={styles.num}>{row.repeats}</td>
            <td className={styles.num}>{row.open}</td>
            <td className={styles.nowrap}>{formatDateTime(row.lastOpenedAt)}</td>
          </tr>
        ))}
      </tbody>
    </Section>
  );
}

export function TechnicianTable({
  rows,
  drill,
}: {
  rows: ReturnType<typeof technicianRows>;
  drill: DrillTo;
}) {
  const unassigned = rows.find((r) => !r.id)?.total;
  return (
    <Section
      title={text.byTechnician}
      note={[unassigned && text.unassigned(unassigned), text.technicianNote]
        .filter(Boolean)
        .join(" ")}
    >
      <thead>
        <tr>
          <th>{azTickets.technician}</th>
          <th className={styles.num}>{text.assigned}</th>
          <th className={styles.num}>{text.closed}</th>
          <th className={styles.num}>{text.open}</th>
          <th className={styles.num}>{text.cancelledShort}</th>
          <th className={styles.num}>{text.avgWork}</th>
          <th className={styles.num}>{text.avgClose}</th>
        </tr>
      </thead>
      <tbody>
        {rows.filter((r) => r.id).map((row) => {
          const to = (status: Drill["status"], count: number) =>
            linked(count ? drill({ status, technicianId: row.id }) : null, count);
          return (
            <tr key={row.id}>
              <td>{row.name ?? text.unknown}</td>
              <td className={styles.num}>{to("all", row.total)}</td>
              <td className={styles.num}>{to("closed", row.closed)}</td>
              <td className={styles.num}>{to("open", row.open)}</td>
              <td className={styles.num}>{to("cancelled", row.cancelled)}</td>
              <td className={styles.num}>{time(row.workMs)}</td>
              <td className={styles.num}>{time(row.closeMs)}</td>
            </tr>
          );
        })}
      </tbody>
    </Section>
  );
}
