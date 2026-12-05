import Link from "next/link";
import { azReports } from "@/lib/i18n/az/reports";
import { share, type Summary as Numbers } from "@/lib/reports/calculate";
import type { Drill } from "@/lib/reports/links";
import styles from "./reports.module.css";

const text = azReports;

interface Change {
  direction: "up" | "down" | "same";
  label: string;
  /** Unset where more or less is neither good nor bad. */
  verdict?: "good" | "bad";
}

function countChange(now: number, before: number, moreIsBad: boolean): Change {
  const diff = now - before;
  if (!diff) return { direction: "same", label: text.unchanged };
  return {
    direction: diff > 0 ? "up" : "down",
    label: diff > 0 ? text.more(diff) : text.fewer(-diff),
    verdict: moreIsBad ? (diff > 0 ? "bad" : "good") : undefined,
  };
}

function timeChange(now: number | null, before: number | null): Change | null {
  if (now === null || before === null) return null;
  const diff = now - before;
  // Less than the smallest unit shown.
  if (Math.abs(diff) < 60_000) return { direction: "same", label: text.unchanged };
  // No verdict: the newer period still has slow requests open, so its average looks better.
  return diff > 0
    ? { direction: "up", label: text.longer(diff) }
    : { direction: "down", label: text.shorter(-diff) };
}

const arrows = { up: "▲", down: "▼", same: "=" } as const;

function Tile({
  label,
  value,
  href,
  note,
  change,
  swatch,
}: {
  label: string;
  value: string | number;
  href?: string | null;
  note?: string;
  change?: Change | null;
  /** The colour this number has in the trend chart. */
  swatch?: "open" | "closed" | "cancelled";
}) {
  return (
    <li className={styles.tile}>
      <span className={styles.tileLabel}>
        {swatch && <span className={styles.swatch} data-series={swatch} aria-hidden />}
        {label}
      </span>
      {href ? (
        <Link href={href} className={styles.tileValue} aria-label={`${label}: ${value}`}>
          {value}
        </Link>
      ) : (
        <span className={styles.tileValue}>{value}</span>
      )}
      {change && (
        <span className={styles.change} data-verdict={change.verdict}>
          <span aria-hidden>{arrows[change.direction]}</span> {change.label}
        </span>
      )}
      {note && <span className={styles.tileNote}>{note}</span>}
    </li>
  );
}

export function Summary({
  current,
  previous,
  previousLabel,
  drill,
}: {
  current: Numbers;
  previous: Numbers | null;
  previousLabel: string | null;
  drill: (target: Drill) => string | null;
}) {
  // A comparison with an empty period says nothing.
  const base = previous && previous.total > 0 ? previous : null;
  const noBase = previous && !base ? text.noPrevious : undefined;
  const time = (ms: number | null) => (ms === null ? text.unknown : text.duration(ms));

  return (
    <section className={styles.panel} aria-label={text.summary}>
      <ul className={styles.tiles}>
        <Tile
          label={text.total}
          value={current.total}
          href={drill({ status: "all" })}
          change={base && countChange(current.total, base.total, false)}
          note={noBase}
        />
        <Tile
          label={text.open}
          swatch="open"
          value={current.open}
          href={drill({ status: "open" })}
          note={text.ofTotal(share(current.open, current.total))}
        />
        <Tile
          label={text.closed}
          swatch="closed"
          value={current.closed}
          href={drill({ status: "closed" })}
          note={text.ofTotal(share(current.closed, current.total))}
        />
        <Tile
          label={text.cancelled}
          swatch="cancelled"
          value={current.cancelled}
          href={drill({ status: "cancelled" })}
          change={base && countChange(current.cancelled, base.cancelled, true)}
          note={text.ofTotal(share(current.cancelled, current.total))}
        />
        <Tile
          label={text.closeTime}
          value={time(current.closeMs)}
          change={base && timeChange(current.closeMs, base.closeMs)}
          note={current.closeMs === null ? text.noData : undefined}
        />
        <Tile
          label={text.acceptTime}
          value={time(current.acceptMs)}
          change={base && timeChange(current.acceptMs, base.acceptMs)}
          note={current.acceptMs === null ? text.noData : undefined}
        />
      </ul>
      <p className={styles.panelNote}>
        {previousLabel ? text.comparedWith(previousLabel) : text.noComparison}
      </p>
    </section>
  );
}
