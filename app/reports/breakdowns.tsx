import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { azReports } from "@/lib/i18n/az/reports";
import { azTickets } from "@/lib/i18n/az/tickets";
import { share, type faultCounts, type statusCounts } from "@/lib/reports/calculate";
import type { ReportFilters } from "@/lib/reports/filters";
import { reportsHref, type Drill } from "@/lib/reports/links";
import styles from "./reports.module.css";

const text = azReports;

function Value({ count, total, href }: { count: number; total: number; href?: string | null }) {
  return (
    <span className={styles.barValue}>
      {href && count > 0 ? <Link href={href}>{count}</Link> : <strong>{count}</strong>}
      <span>{share(count, total)}%</span>
    </span>
  );
}

const width = (count: number, highest: number) => ({
  width: `${highest ? (count / highest) * 100 : 0}%`,
});

/** All statuses in the order a request goes through them. */
export function StatusBreakdown({
  rows,
  total,
  drill,
}: {
  rows: ReturnType<typeof statusCounts>;
  total: number;
  drill: (target: Drill) => string | null;
}) {
  const highest = Math.max(...rows.map((r) => r.count));

  return (
    <section className={styles.panel}>
      <h2>{text.byStatus}</h2>
      <ul className={styles.bars}>
        {rows.map(({ status, count }) => (
          <li key={status} data-status={status} data-empty={count === 0 || undefined}>
            <span className={styles.barLabel}>
              <StatusBadge status={status} />
            </span>
            <span className={styles.track} aria-hidden>
              <span style={width(count, highest)} />
            </span>
            <Value count={count} total={total} href={drill({ status })} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Fault types, the most frequent first. Choosing one filters the whole report. */
export function FaultBreakdown({
  rows,
  total,
  filters,
}: {
  rows: ReturnType<typeof faultCounts>;
  total: number;
  filters: ReportFilters;
}) {
  const highest = Math.max(...rows.map((r) => r.count));

  return (
    <section className={styles.panel}>
      <h2>{text.byFault}</h2>
      <ul className={styles.bars}>
        {rows.map(({ fault, count }) => (
          <li key={fault} data-empty={count === 0 || undefined}>
            <span className={styles.barLabel}>
              {count > 0 && !filters.fault ? (
                <Link href={reportsHref({ ...filters, fault })}>{azTickets.faults[fault]}</Link>
              ) : (
                azTickets.faults[fault]
              )}
            </span>
            <span className={styles.track} aria-hidden>
              <span style={width(count, highest)} />
            </span>
            <Value count={count} total={total} />
          </li>
        ))}
      </ul>
      <p className={`${styles.panelNote} no-print`}>
        {filters.fault ? (
          <Link href={reportsHref({ ...filters, fault: "" })}>{text.clearFault}</Link>
        ) : (
          text.faultHint
        )}
      </p>
    </section>
  );
}
