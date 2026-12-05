import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azReports } from "@/lib/i18n/az/reports";
import { azTickets, formatDateTime } from "@/lib/i18n/az/tickets";
import {
  faultCounts,
  fridgeRows,
  repeatNumbers,
  selectTickets,
  stageDurations,
  statusCounts,
  storeRows,
  summarize,
  technicianRows,
  trend,
} from "@/lib/reports/calculate";
import { parseReportFilters, previousRange, type ReportParams } from "@/lib/reports/filters";
import { reportsHref, requestsHref, type Drill } from "@/lib/reports/links";
import { FaultBreakdown, StatusBreakdown } from "./breakdowns";
import { readReportTickets } from "./data";
import { FilterBar } from "./filter-bar";
import { Journey } from "./journey";
import styles from "./reports.module.css";
import { Summary } from "./summary";
import { FridgeTable, StoreTable, TechnicianTable } from "./tables";
import { TrendChart } from "./trend-chart";

const text = azReports;

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<ReportParams>;
}) {
  await requirePermission("reports.view");
  // Without it RLS would hide every ticket and the report would show zeros.
  await requirePermission("tickets.view");

  const filters = parseReportFilters(await searchParams);
  const all = await readReportTickets();
  const cohort = selectTickets(all, filters);
  const previous = previousRange(filters);

  const stores = new Map(all.map((t) => [t.storeId, t.storeName]));
  const technicians = new Map(
    all.flatMap((t) => (t.technicianId ? [[t.technicianId, t.technicianName] as const] : [])),
  );
  // A fridge that moved: searching its code would also show the other store's requests.
  const moved = (code: string) =>
    new Set(all.filter((t) => t.equipmentCode === code).map((t) => t.storeId)).size > 1;
  const drill = (target: Drill) =>
    filters.storeId && target.code && moved(target.code)
      ? null
      : requestsHref(filters, stores, target);

  const chosen = [
    text.range(filters.from, filters.to),
    filters.storeId && (stores.get(filters.storeId) ?? text.selectedStore),
    filters.technicianId && (technicians.get(filters.technicianId) ?? text.selectedTechnician),
    filters.fault && azTickets.faults[filters.fault],
  ].filter(Boolean);
  const listHref = drill({ status: "all" });

  return (
    <div className={styles.report}>
      <PageHeader
        title={az.sections.reports}
        subtitle={chosen.join(", ")}
        actions={
          listHref && (
            <Link href={listHref} className="button secondary small no-print">
              {text.requestsList}
            </Link>
          )
        }
      />

      <FilterBar filters={filters} stores={stores} technicians={technicians} />

      <p className={styles.cohort}>
        {text.cohort} <span>{text.generatedAt(formatDateTime(new Date().toISOString()))}</span>
      </p>

      {cohort.length === 0 ? (
        all.length === 0 ? (
          <EmptyState icon="" title={text.noTicketsTitle} text={text.noTicketsText} />
        ) : (
          <EmptyState
            icon=""
            title={text.emptyTitle}
            text={text.emptyText}
            action={
              <Link
                href={reportsHref({
                  period: "all",
                  from: "",
                  to: "",
                  storeId: "",
                  technicianId: "",
                  fault: "",
                })}
                className="button small"
              >
                {text.emptyAction}
              </Link>
            }
          />
        )
      ) : (
        <>
          {filters.fault && <p className={styles.cohort}>{text.noListLink}</p>}
          <Summary
            current={summarize(cohort)}
            previous={previous && summarize(selectTickets(all, filters, previous))}
            previousLabel={previous && text.range(previous.from, previous.to)}
            drill={drill}
          />
          <Journey {...stageDurations(cohort)} />
          <TrendChart {...trend(cohort, filters)} drill={drill} />
          <div className={styles.pair}>
            <StatusBreakdown rows={statusCounts(cohort)} total={cohort.length} drill={drill} />
            <FaultBreakdown
              rows={faultCounts(cohort)}
              total={cohort.length}
              filters={filters}
            />
          </div>
          <StoreTable rows={storeRows(cohort)} total={cohort.length} drill={drill} />
          <FridgeTable rows={fridgeRows(cohort, repeatNumbers(all))} drill={drill} />
          <TechnicianTable rows={technicianRows(cohort)} drill={drill} />
        </>
      )}

      <section className={styles.rules}>
        <h2>{text.howCounted}</h2>
        <ul>
          {text.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
