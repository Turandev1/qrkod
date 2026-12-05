import { azReports } from "@/lib/i18n/az/reports";
import { share, type stageDurations } from "@/lib/reports/calculate";
import styles from "./reports.module.css";

const text = azReports;

/** Where the time of a request goes, from opening to closing. */
export function Journey({ count, totalMs, stages }: ReturnType<typeof stageDurations>) {
  const longest = Math.max(...stages.map((stage) => stage.ms));

  return (
    <section className={styles.panel}>
      <div className={styles.journeyHead}>
        <div>
          <h2>{text.journey}</h2>
          <p className={styles.sub}>{count ? text.journeyIntro(count) : text.journeyEmpty}</p>
        </div>
        {count > 0 && (
          <p className={styles.journeyTotal}>
            <span>{text.journeyTotal}</span>
            <strong>{text.duration(totalMs)}</strong>
          </p>
        )}
      </div>

      {count > 0 && (
        <>
          {/* The list below carries every value; the bar only shows the proportions. */}
          <div className={styles.journeyBar} aria-hidden>
            {stages.map((stage, i) => (
              <span
                key={stage.key}
                data-stage={i + 1}
                style={{ flexGrow: stage.ms }}
                title={`${text.stages[stage.key]}: ${text.duration(stage.ms)}`}
              />
            ))}
          </div>
          <ol className={styles.stages}>
            {stages.map((stage, i) => (
              <li key={stage.key} data-stage={i + 1}>
                <span className={styles.stageName}>{text.stages[stage.key]}</span>
                <strong>{text.duration(stage.ms)}</strong>
                <span className={styles.sub}>{text.ofTime(share(stage.ms, totalMs))}</span>
                {stage.ms === longest && longest > 0 && (
                  <span className={styles.longest}>{text.longestStage}</span>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
