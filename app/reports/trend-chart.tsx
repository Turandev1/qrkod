import Link from "next/link";
import { azReports } from "@/lib/i18n/az/reports";
import { axisMax, type trend } from "@/lib/reports/calculate";
import type { Drill } from "@/lib/reports/links";
import styles from "./reports.module.css";

const text = azReports;

// From the baseline up.
const SERIES = [
  { key: "closed", label: text.closed },
  { key: "open", label: text.seriesOpen },
  { key: "cancelled", label: text.cancelled },
] as const;

/** Stacked columns: requests opened per day, week or month, by what became of them. */
export function TrendChart({
  unit,
  buckets,
  drill,
}: ReturnType<typeof trend> & { drill: (target: Drill) => string | null }) {
  const max = axisMax(Math.max(0, ...buckets.map((b) => b.total)));
  // Few enough dates under the axis to stay apart.
  const every = Math.ceil(buckets.length / 8);

  return (
    <section className={styles.panel}>
      <div className={styles.chartHead}>
        <div>
          <h2>{text.trend}</h2>
          <p className={styles.sub}>{text.units[unit]}</p>
        </div>
        <ul className={styles.legend}>
          {SERIES.map((s) => (
            <li key={s.key}>
              <span className={styles.swatch} data-series={s.key} aria-hidden />
              {s.label}
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.chart}>
        <div className={styles.yAxis} aria-hidden>
          <span>{max}</span>
          <span>{max / 2}</span>
          <span>0</span>
        </div>
        <ol className={styles.plot} data-dense={buckets.length > 40 || undefined}>
          {buckets.map((bucket, i) => {
            const period =
              bucket.from === bucket.to
                ? text.day(bucket.from)
                : text.range(bucket.from, bucket.to);
            const label = text.column(
              period,
              bucket.total,
              bucket.closed,
              bucket.open,
              bucket.cancelled,
            );
            const href = bucket.total ? drill({ status: "all", range: bucket }) : null;
            const top = [...SERIES].reverse().find((s) => bucket[s.key] > 0)?.key;
            const column = (
              <>
                {bucket.total > 0 && (
                  <span
                    className={styles.stack}
                    style={{ height: `${(bucket.total / max) * 100}%` }}
                  >
                    {SERIES.filter((s) => bucket[s.key] > 0).map((s) => (
                      <span
                        key={s.key}
                        data-series={s.key}
                        data-top={s.key === top || undefined}
                        style={{ flexGrow: bucket[s.key] }}
                      />
                    ))}
                  </span>
                )}
                {/* The same words are the column's accessible name. */}
                <span
                  className={styles.tip}
                  data-side={i < buckets.length / 2 ? "start" : "end"}
                  aria-hidden
                >
                  <strong>{bucket.total}</strong> {period}
                  {SERIES.map((s) => (
                    <span key={s.key}>
                      <span className={styles.swatch} data-series={s.key} />
                      {s.label}: {bucket[s.key]}
                    </span>
                  ))}
                </span>
              </>
            );

            return (
              <li key={bucket.from}>
                {href ? (
                  <Link href={href} className={styles.column} aria-label={label} prefetch={false}>
                    {column}
                  </Link>
                ) : (
                  <span className={styles.column} tabIndex={0} role="img" aria-label={label}>
                    {column}
                  </span>
                )}
                {i % every === 0 && (
                  <span
                    className={styles.tick}
                    data-minor={(i / every) % 2 === 1 || undefined}
                    aria-hidden
                  >
                    {text.bucket(bucket.from, unit)}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <details className={`${styles.asTable} no-print`}>
        <summary>{text.asTable}</summary>
        <div className={`table-wrap ${styles.scroll}`}>
          <table>
            <thead>
              <tr>
                <th>{text.date}</th>
                <th className={styles.num}>{text.total}</th>
                {SERIES.map((s) => (
                  <th key={s.key} className={styles.num}>
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {buckets.map((bucket) => (
                <tr key={bucket.from}>
                  <td>{text.range(bucket.from, bucket.to)}</td>
                  <td className={styles.num}>{bucket.total}</td>
                  {SERIES.map((s) => (
                    <td key={s.key} className={styles.num}>
                      {bucket[s.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
