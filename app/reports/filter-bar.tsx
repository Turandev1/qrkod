import Link from "next/link";
import { azReports } from "@/lib/i18n/az/reports";
import { azTickets } from "@/lib/i18n/az/tickets";
import { DEFAULT_PRESET, PRESETS, type ReportFilters } from "@/lib/reports/filters";
import { reportsHref } from "@/lib/reports/links";
import { FAULT_TYPES } from "@/lib/tickets/status";
import styles from "./reports.module.css";

const text = azReports;

/** The options of a select, by name; a chosen id that no ticket has is still listed. */
function options(names: ReadonlyMap<string, string | null>, chosen: string, unknown: string) {
  const list = new Map([...names].map(([id, name]) => [id, name ?? text.unknown]));
  if (chosen && !list.has(chosen)) list.set(chosen, unknown);
  return [...list]
    .sort(([, a], [, b]) => a.localeCompare(b, "az"))
    .map(([id, name]) => (
      <option key={id} value={id}>
        {name}
      </option>
    ));
}

export function FilterBar({
  filters,
  stores,
  technicians,
}: {
  filters: ReportFilters;
  stores: ReadonlyMap<string, string | null>;
  technicians: ReadonlyMap<string, string | null>;
}) {
  const custom = filters.period === "custom";

  return (
    <div className="no-print">
      <nav className={`segmented ${styles.periods}`} aria-label={text.periodLabel}>
        {PRESETS.map((preset) => (
          <Link
            key={preset}
            href={reportsHref({ ...filters, period: preset })}
            aria-current={filters.period === preset ? "page" : undefined}
          >
            {text.periods[preset]}
          </Link>
        ))}
      </nav>

      {/* The key resets the fields when the URL changes. */}
      <form className={`toolbar ${styles.filters}`} key={JSON.stringify(filters)}>
        {!custom && filters.period !== DEFAULT_PRESET && (
          <input type="hidden" name="period" value={filters.period} />
        )}
        <select name="store" aria-label={azTickets.store} defaultValue={filters.storeId}>
          <option value="">{text.allStores}</option>
          {options(stores, filters.storeId, text.selectedStore)}
        </select>
        <select
          name="technician"
          aria-label={azTickets.technician}
          defaultValue={filters.technicianId}
        >
          <option value="">{text.allTechnicians}</option>
          {options(technicians, filters.technicianId, text.selectedTechnician)}
        </select>
        <select name="fault" aria-label={azTickets.fault} defaultValue={filters.fault}>
          <option value="">{text.allFaults}</option>
          {FAULT_TYPES.map((fault) => (
            <option key={fault} value={fault}>
              {azTickets.faults[fault]}
            </option>
          ))}
        </select>
        {/* Empty for a preset: a filled date would turn it into a custom period. */}
        <label>
          {text.from}
          <input name="from" type="date" defaultValue={custom ? filters.from : ""} />
        </label>
        <label>
          {text.to}
          <input name="to" type="date" defaultValue={custom ? filters.to : ""} />
        </label>
        <button type="submit">{text.apply}</button>
        <Link href="/reports">{text.reset}</Link>
      </form>
    </div>
  );
}
