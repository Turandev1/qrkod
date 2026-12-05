# Dispetçer paneli

## İstinadlar (kod burada təkrarlanmır)

Bu fayldakı kodun birbaşa və ya dolayı istifadə etdiyi, başqa faylda yerləşən kod:

- [01-ortaq.md](01-ortaq.md): `app/admin/customers/matches.ts`, `components/action-form.tsx`, `components/nav-link.tsx`, `components/panel-shell.tsx`, `components/sidebar-menu.tsx`, `components/ticket-files.tsx`, `lib/admin/sections.ts`, `lib/auth/actions.ts`, `lib/auth/load-user.ts`, `lib/auth/session.ts`, `lib/auth/types.ts`, `lib/env.ts`, `lib/forms.ts`, `lib/i18n/az-tech.ts`, `lib/i18n/az-tickets.ts`, `lib/i18n/az.ts`, `lib/rbac/permissions.ts`, `lib/supabase/admin.ts`, `lib/supabase/cookies.ts`, `lib/supabase/select-all.ts`, `lib/supabase/server.ts`, `lib/tickets/actions.ts`, `lib/tickets/file-rules.ts`, `lib/tickets/perform.ts`, `lib/tickets/status.ts`
- [08-verilenler-bazasi.md](08-verilenler-bazasi.md): `lib/supabase/database.types.ts`

## `app/dispatch/[id]/history.ts`

```ts
import { azDispatch } from "@/lib/i18n/az-dispatch";
import { azTickets } from "@/lib/i18n/az-tickets";
import type { TicketStatus } from "@/lib/tickets/status";

/** What happened, in words. An event from elsewhere keeps its name. */
export function describeEvent({
  event,
  old_status,
  new_status,
}: {
  event: string;
  old_status: TicketStatus | null;
  new_status: TicketStatus | null;
}): string {
  if (event === "ticket.status_changed" && old_status && new_status) {
    return `${azTickets.statuses[old_status]} → ${azTickets.statuses[new_status]}`;
  }
  const names: Record<string, string> = azDispatch.events;
  return Object.hasOwn(names, event) ? names[event] : event;
}
```

## `app/dispatch/[id]/page.tsx`

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { TicketFiles } from "@/components/ticket-files";
import { requirePermission } from "@/lib/auth/session";
import { isUuid } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azDispatch } from "@/lib/i18n/az-dispatch";
import { azTickets, formatDateTime } from "@/lib/i18n/az-tickets";
import { selectAll } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import { availableActions } from "@/lib/tickets/status";
import { listAssignableTechnicians } from "@/lib/tickets/technicians";
import styles from "../dispatch.module.css";
import { needsReassign } from "../filters";
import { describeEvent } from "./history";
import { TicketActionForm } from "./ticket-action";

const text = azDispatch;

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("tickets.view");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: ticket, error } = await supabase
    .from("tickets")
    // One literal: the result's type is read from it.
    .select(
      "id, number, status, fault_type, description, contact_phone, work_done, technician_id, created_at, accepted_at, assigned_at, completed_at, closed_at, cancelled_at, customers(name, address), equipment(code, model), technician:profiles!technician_id(full_name)",
    )
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error("Could not read the ticket", { cause: error });
  if (!ticket) notFound();

  const [events, technicians] = await Promise.all([
    selectAll((from, to) =>
      supabase
        .from("ticket_events")
        .select(
          "id, event, old_status, new_status, note, created_at, actor_id, actor:profiles!actor_id(full_name), assigned:profiles!technician_id(full_name)",
        )
        .eq("ticket_id", ticket.id)
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    listAssignableTechnicians(),
  ]);

  const seen = { status: ticket.status, technicianId: ticket.technician_id };
  const times = [
    [azTickets.openedAt, ticket.created_at],
    [text.acceptedAt, ticket.accepted_at],
    [text.assignedAt, ticket.assigned_at],
    [text.completedAt, ticket.completed_at],
    [text.closedAt, ticket.closed_at],
    [text.cancelledAt, ticket.cancelled_at],
  ] as const;

  return (
    <>
      <div className="page-head">
        <h1>
          {text.ticket} {azTickets.number}
          {ticket.number} <span className="badge">{azTickets.statuses[ticket.status]}</span>
        </h1>
        <Link href="/dispatch">{az.common.back}</Link>
      </div>

      {needsReassign(ticket, technicians) && (
        <p className="error" role="alert">
          {text.unavailableWarning}
        </p>
      )}

      <dl className={styles.details}>
        <dt>{azTickets.store}</dt>
        <dd>{ticket.customers?.name ?? "—"}</dd>
        <dt>{azTickets.address}</dt>
        <dd>{ticket.customers?.address ?? "—"}</dd>
        <dt>{azTickets.equipment}</dt>
        <dd>{ticket.equipment?.code ?? "—"}</dd>
        <dt>{text.model}</dt>
        <dd>{ticket.equipment?.model ?? "—"}</dd>
        <dt>{azTickets.fault}</dt>
        <dd>{azTickets.faults[ticket.fault_type]}</dd>
        <dt>{azTickets.description}</dt>
        <dd className={styles.text}>{ticket.description ?? "—"}</dd>
        <dt>{azTickets.contactPhone}</dt>
        <dd>
          <a href={`tel:${ticket.contact_phone}`}>{ticket.contact_phone}</a>
        </dd>
        <dt>{azTickets.technician}</dt>
        <dd>{ticket.technician?.full_name ?? "—"}</dd>
        <dt>{azTickets.workDone}</dt>
        <dd className={styles.text}>{ticket.work_done ?? "—"}</dd>
        {times.map(
          ([label, value]) =>
            value && [
              <dt key={`dt:${label}`}>{label}</dt>,
              <dd key={`dd:${label}`}>{formatDateTime(value)}</dd>,
            ],
        )}
      </dl>

      <h2>{azTickets.files}</h2>
      <TicketFiles ticketId={ticket.id} />

      <h2>{az.common.actions}</h2>
      <div className="card-grid">
        {availableActions(seen, user).map((action) => (
          <div className="card" key={action}>
            <TicketActionForm
              ticketId={ticket.id}
              action={action}
              seen={seen}
              technicians={technicians}
            />
          </div>
        ))}
      </div>

      <h2>{text.history}</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{text.time}</th>
              <th>{text.what}</th>
              <th>{text.who}</th>
              <th>{azTickets.note}</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id}>
                <td className={styles.nowrap}>{formatDateTime(e.created_at)}</td>
                <td>
                  {describeEvent(e)}
                  {e.assigned && `: ${e.assigned.full_name}`}
                </td>
                <td>{e.actor_id ? e.actor?.full_name : text.publicForm}</td>
                <td className={styles.text}>{e.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
```

## `app/dispatch/[id]/ticket-action.tsx`

```tsx
import { ActionForm } from "@/components/action-form";
import { azDispatch } from "@/lib/i18n/az-dispatch";
import { azTickets } from "@/lib/i18n/az-tickets";
import { ticketAction } from "@/lib/tickets/actions";
import { MAX_TEXT } from "@/lib/tickets/perform";
import { TICKET_ACTIONS, type TicketAction, type TicketState } from "@/lib/tickets/status";
import type { Technician } from "@/lib/tickets/technicians";

const textLabels = {
  work_done: azTickets.workDone,
  reason: azTickets.reason,
  note: azTickets.note,
};

/** The form of one action: its button and whatever has to be entered with it. */
export function TicketActionForm({
  ticketId,
  action,
  seen,
  technicians,
}: {
  ticketId: string;
  action: TicketAction;
  seen: TicketState;
  technicians: readonly Technician[];
}) {
  const rule = TICKET_ACTIONS[action];
  const requires = "requires" in rule ? rule.requires : undefined;
  const others = technicians.filter((t) => t.id !== seen.technicianId);

  if (requires === "technician" && others.length === 0) {
    return <p className="muted">{azDispatch.noOtherTechnician}</p>;
  }

  return (
    <ActionForm
      key={`${action}:${seen.status}:${seen.technicianId}`}
      action={ticketAction.bind(null, ticketId, action, seen)}
      submitLabel={
        action === "assign" && seen.technicianId
          ? azDispatch.changeTechnician
          : azTickets.actions[action]
      }
      confirm={action === "cancel" ? azDispatch.cancelConfirm : undefined}
      buttonClassName={action === "cancel" ? "danger" : undefined}
      resetOnSuccess={action === "note"}
    >
      {requires === "technician" ? (
        <label>
          {azTickets.technician}
          <select name="technician_id" required defaultValue="">
            <option value="" disabled>
              {azDispatch.chooseTechnician}
            </option>
            {others.map((t) => (
              <option key={t.id} value={t.id}>
                {t.phone ? `${t.fullName} (${t.phone})` : t.fullName}
              </option>
            ))}
          </select>
        </label>
      ) : (
        requires && (
          <label>
            {textLabels[requires]}
            <textarea name="text" rows={3} maxLength={MAX_TEXT} required />
          </label>
        )
      )}
    </ActionForm>
  );
}
```

## `app/dispatch/dispatch.module.css`

```css
.search {
  flex: 1 1 18rem;
}

.nowrap {
  white-space: nowrap;
}

/* An open ticket whose technician can no longer work on it. */
.stranded {
  background: color-mix(in srgb, var(--danger) 10%, transparent);
}

.details {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.35rem 1rem;
}

.details dt {
  font-weight: 600;
}

.details dd {
  margin: 0;
  overflow-wrap: anywhere;
}

/* Text typed by people keeps its line breaks. */
.text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
```

## `app/dispatch/filters.ts`

```ts
// The list's filters. Everything here comes from the URL, so an invalid value is ignored.
import { isUuid } from "@/lib/forms";
import { REASSIGNABLE_STATUSES, TICKET_STATUSES, type TicketStatus } from "@/lib/tickets/status";
import { matches } from "../admin/customers/matches";

export interface Filters {
  query: string;
  /** "open" is the default. */
  status: TicketStatus | "open" | "all";
  technicianId: string;
  /** Creation dates in Baku, "YYYY-MM-DD", both inclusive. */
  from: string;
  to: string;
}

export type SearchParams = Partial<
  Record<"q" | "status" | "technician" | "from" | "to", string | string[]>
>;

const text = (value: string | string[] | undefined) =>
  typeof value === "string" ? value.trim() : "";

/** The value if it is a real calendar date of this century, otherwise "". */
function date(value: string): string {
  if (!/^20\d\d-\d\d-\d\d$/.test(value)) return "";
  const parsed = new Date(`${value}T00:00:00Z`);
  // "2026-02-30" parses as a date in March.
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value) ? value : "";
}

export function parseFilters(params: SearchParams): Filters {
  const status = text(params.status);
  const technician = text(params.technician);
  return {
    query: text(params.q),
    status:
      status === "all" ? "all" : (TICKET_STATUSES.find((known) => known === status) ?? "open"),
    technicianId: isUuid(technician) ? technician.toLowerCase() : "",
    from: date(text(params.from)),
    to: date(text(params.to)),
  };
}

// Baku is UTC+4 all year.
const dayStart = (day: string) => Date.parse(`${day}T00:00:00+04:00`);
const DAY = 24 * 60 * 60 * 1000;

/** The bounds of tickets.created_at: from `gte` up to, but not including, `lt`. */
export function createdRange({ from, to }: Pick<Filters, "from" | "to">) {
  return {
    gte: from ? new Date(dayStart(from)).toISOString() : null,
    lt: to ? new Date(dayStart(to) + DAY).toISOString() : null,
  };
}

/** Search by ticket number, store name, equipment code or contact phone. */
export function matchesSearch(
  query: string,
  ticket: { number: number; store?: string; code?: string; phone: string },
): boolean {
  if (matches(query, String(ticket.number), ticket.store, ticket.code, ticket.phone)) return true;
  // A phone typed with spaces or the local way ("050 111-00-01"); stored as +994501110001.
  if (!/^[+\d\s()-]+$/.test(query)) return false;
  const digits = query.replace(/\D/g, "").replace(/^0/, "");
  return digits.length >= 3 && ticket.phone.replace(/\D/g, "").includes(digits);
}

/** The technician has work to do on the ticket but can no longer be given one. */
export function needsReassign(
  ticket: { status: TicketStatus; technician_id: string | null },
  assignable: readonly { id: string }[],
): boolean {
  return (
    ticket.technician_id !== null &&
    REASSIGNABLE_STATUSES.includes(ticket.status) &&
    !assignable.some((t) => t.id === ticket.technician_id)
  );
}
```

## `app/dispatch/layout.tsx`

```tsx
export { PanelShell as default } from "@/components/panel-shell";
```

## `app/dispatch/page.tsx`

```tsx
import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azDispatch } from "@/lib/i18n/az-dispatch";
import { azTickets, formatDateTime } from "@/lib/i18n/az-tickets";
import { selectAll } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import { OPEN_STATUSES, TICKET_STATUSES } from "@/lib/tickets/status";
import { listAssignableTechnicians } from "@/lib/tickets/technicians";
import styles from "./dispatch.module.css";
import {
  createdRange,
  matchesSearch,
  needsReassign,
  parseFilters,
  type SearchParams,
} from "./filters";

const text = azDispatch;

export default async function DispatchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePermission("tickets.view");
  const filters = parseFilters(await searchParams);
  const { query, status, technicianId, from, to } = filters;
  const created = createdRange(filters);

  const supabase = await createClient();
  const [all, assignable] = await Promise.all([
    selectAll((first, last) => {
      let rows = supabase
        .from("tickets")
        // One literal: the result's type is read from it.
        .select(
          "id, number, status, fault_type, contact_phone, created_at, technician_id, customers(name), equipment(code), technician:profiles!technician_id(full_name)",
        )
        .is("deleted_at", null);
      if (status === "open") rows = rows.in("status", OPEN_STATUSES);
      else if (status !== "all") rows = rows.eq("status", status);
      if (created.gte) rows = rows.gte("created_at", created.gte);
      if (created.lt) rows = rows.lt("created_at", created.lt);
      return rows
        .order("created_at", { ascending: false })
        .order("number", { ascending: false })
        .range(first, last);
    }),
    listAssignableTechnicians(),
  ]);

  const tickets = all.filter(
    (t) =>
      (!technicianId || t.technician_id === technicianId) &&
      matchesSearch(query, {
        number: t.number,
        store: t.customers?.name,
        code: t.equipment?.code,
        phone: t.contact_phone,
      }),
  );

  // Whoever can be assigned, plus former technicians who appear on these tickets.
  const technicians = new Map(assignable.map((t) => [t.id, t.fullName]));
  for (const t of all) {
    if (t.technician_id && t.technician) technicians.set(t.technician_id, t.technician.full_name);
  }
  if (technicianId && !technicians.has(technicianId)) {
    technicians.set(technicianId, text.selectedTechnician);
  }

  return (
    <>
      <div className="page-head">
        <h1>{az.sections.dispatch}</h1>
      </div>

      <form className="toolbar" key={JSON.stringify(filters)}>
        <input
          name="q"
          type="search"
          className={styles.search}
          placeholder={text.search}
          aria-label={az.common.search}
          defaultValue={query}
        />
        <select
          name="status"
          aria-label={azTickets.status}
          defaultValue={status === "open" ? "" : status}
        >
          <option value="">{text.openTickets}</option>
          <option value="all">{text.allStatuses}</option>
          {TICKET_STATUSES.map((s) => (
            <option key={s} value={s}>
              {azTickets.statuses[s]}
            </option>
          ))}
        </select>
        <select name="technician" aria-label={azTickets.technician} defaultValue={technicianId}>
          <option value="">{text.allTechnicians}</option>
          {[...technicians]
            .sort(([, a], [, b]) => a.localeCompare(b, "az"))
            .map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
        </select>
        <label>
          {text.from} <input name="from" type="date" defaultValue={from} />
        </label>
        <label>
          {text.to} <input name="to" type="date" defaultValue={to} />
        </label>
        <button type="submit">{az.common.search}</button>
        <Link href="/dispatch">{text.reset}</Link>
      </form>

      {tickets.length === 0 ? (
        <p className="muted">{az.common.empty}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{azTickets.number}</th>
                <th>{azTickets.openedAt}</th>
                <th>{azTickets.status}</th>
                <th>{azTickets.store}</th>
                <th>{azTickets.equipment}</th>
                <th>{azTickets.fault}</th>
                <th>{azTickets.contactPhone}</th>
                <th>{azTickets.technician}</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => {
                const stranded = needsReassign(t, assignable);
                return (
                  <tr key={t.id} className={stranded ? styles.stranded : undefined}>
                    <td>
                      <Link href={`/dispatch/${t.id}`}>{t.number}</Link>
                    </td>
                    <td className={styles.nowrap}>{formatDateTime(t.created_at)}</td>
                    <td>
                      <span className="badge">{azTickets.statuses[t.status]}</span>
                    </td>
                    <td>{t.customers?.name}</td>
                    <td className={styles.nowrap}>{t.equipment?.code}</td>
                    <td>{azTickets.faults[t.fault_type]}</td>
                    <td className={styles.nowrap}>{t.contact_phone}</td>
                    <td>
                      {t.technician?.full_name}
                      {stranded && <div className="error">{text.needsReassign}</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
```

## `lib/i18n/az-dispatch.ts`

```ts
// Text of the dispatcher panel. Statuses, faults and actions are in az-tickets.ts.
export const azDispatch = {
  search: "№, mağaza, soyuducu kodu və ya telefon",
  openTickets: "Açıq sifarişlər",
  allStatuses: "Bütün statuslar",
  allTechnicians: "Bütün texniklər",
  selectedTechnician: "Seçilmiş texnik",
  from: "Tarixdən",
  to: "Tarixədək",
  reset: "Filtrləri sıfırla",
  needsReassign: "Yenidən təyin edin",
  unavailableWarning:
    "Təyin edilmiş texnikə artıq sifariş vermək olmur (deaktivdir və ya texnik deyil). Başqa texnik təyin edin.",
  ticket: "Sifariş",
  model: "Model",
  assignedAt: "Texnik təyin edilib",
  acceptedAt: "Qəbul edilib",
  completedAt: "İş bitirilib",
  closedAt: "Bağlanıb",
  cancelledAt: "Ləğv edilib",
  chooseTechnician: "Texniki seçin",
  noOtherTechnician: "Təyin edilə bilən başqa texnik yoxdur.",
  changeTechnician: "Texniki dəyiş",
  cancelConfirm: "Sifariş ləğv edilsin?",
  history: "Tarixçə",
  time: "Vaxt",
  what: "Hadisə",
  who: "Kim",
  publicForm: "Müraciət forması",
  events: {
    "ticket.created": "Müraciət açıldı",
    "ticket.assigned": "Texnik təyin edildi",
    "ticket.closed": "Sifariş bağlandı",
    "ticket.note": "Qeyd əlavə edildi",
    "ticket.status_changed": "Status dəyişdi",
  },
} as const;
```

## `lib/tickets/technicians.ts`

```ts
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export interface Technician {
  id: string;
  fullName: string;
  phone: string | null;
}

/** Who can be given a ticket. Check the caller's tickets.view or tickets.assign first. */
export async function listAssignableTechnicians(): Promise<Technician[]> {
  const { data, error } = await createAdminClient().rpc("assignable_technicians");
  if (error) throw new Error("Could not read the technicians", { cause: error });
  return data.map((t) => ({ id: t.id, fullName: t.full_name, phone: t.phone }));
}
```

## `tests/unit/dispatch.test.ts`

```ts
import { describe, expect, test } from "vitest";
import { describeEvent } from "@/app/dispatch/[id]/history";
import { createdRange, matchesSearch, needsReassign, parseFilters } from "@/app/dispatch/filters";
import { TICKET_STATUSES } from "@/lib/tickets/status";

const ID = "a0000000-0000-4000-8000-000000000004";
const DEFAULTS = { query: "", status: "open", technicianId: "", from: "", to: "" };

describe("parseFilters", () => {
  test("shows open tickets by default", () => {
    expect(parseFilters({})).toEqual(DEFAULTS);
    // What the GET form sends when nothing is chosen.
    expect(parseFilters({ q: "", status: "", technician: "", from: "", to: "" })).toEqual(DEFAULTS);
  });

  test.each(["all", ...TICKET_STATUSES])("accepts status %s", (status) => {
    expect(parseFilters({ status }).status).toBe(status);
  });

  test("reads the other filters", () => {
    const params = {
      q: " 1005 ",
      technician: ID.toUpperCase(),
      from: "2026-11-01",
      to: "2028-02-29",
    };
    expect(parseFilters(params)).toEqual({
      ...DEFAULTS,
      query: "1005",
      technicianId: ID,
      from: "2026-11-01",
      to: "2028-02-29",
    });
  });

  test("ignores invalid and repeated values", () => {
    expect(parseFilters({ status: "toString", technician: "1", from: "yesterday" })).toEqual(
      DEFAULTS,
    );
    expect(
      parseFilters({ q: ["a", "b"], status: ["new", "closed"], technician: [ID, ID] }),
    ).toEqual(DEFAULTS);
  });

  test.each(["2026-02-29", "2026-02-30", "2026-13-01", "2026-00-10", "2026-1-1", "0000-01-01"])(
    "ignores the date %s",
    (day) => {
      expect(parseFilters({ from: day, to: day })).toEqual(DEFAULTS);
    },
  );
});

describe("createdRange", () => {
  test("covers whole Baku days", () => {
    expect(createdRange({ from: "2026-12-04", to: "2026-12-04" })).toEqual({
      gte: "2026-12-03T20:00:00.000Z",
      lt: "2026-12-04T20:00:00.000Z",
    });
  });

  test("crosses a year", () => {
    expect(createdRange({ from: "2027-01-01", to: "2026-12-31" })).toEqual({
      gte: "2026-12-31T20:00:00.000Z",
      lt: "2026-12-31T20:00:00.000Z",
    });
  });

  test("leaves a missing side open", () => {
    expect(createdRange({ from: "", to: "" })).toEqual({ gte: null, lt: null });
  });
});

describe("matchesSearch", () => {
  const ticket = {
    number: 1005,
    store: "Nərimanov Market",
    code: "AZ-000002",
    phone: "+994501110001",
  };

  test.each([
    "",
    "1005",
    "nərimanov",
    "MARKET",
    "az-000002",
    "+99450111",
    "+994 50 111 00 01",
    "050 111-00-01",
    "(050) 111 00 01",
  ])("finds the ticket by %j", (query) => {
    expect(matchesSearch(query, ticket)).toBe(true);
  });

  test.each(["1006", "yasamal", "AZ-000003", "055 111 00 01", "- -", "market 050"])(
    "does not find it by %j",
    (query) => {
      expect(matchesSearch(query, ticket)).toBe(false);
    },
  );

  test("works without a visible store and fridge", () => {
    expect(matchesSearch("1005", { number: 1005, phone: ticket.phone })).toBe(true);
    expect(matchesSearch("market", { number: 1005, phone: ticket.phone })).toBe(false);
  });
});

describe("needsReassign", () => {
  const assignable = [{ id: "other" }];

  test.each(TICKET_STATUSES)("%s", (status) => {
    const expected = ["assigned", "on_the_way", "in_repair", "waiting_parts"].includes(status);
    expect(needsReassign({ status, technician_id: ID }, assignable)).toBe(expected);
  });

  test("not for an assignable technician or no technician", () => {
    expect(needsReassign({ status: "assigned", technician_id: "other" }, assignable)).toBe(false);
    expect(needsReassign({ status: "assigned", technician_id: null }, assignable)).toBe(false);
  });
});

describe("describeEvent", () => {
  test("names both statuses of a change", () => {
    const change = { old_status: "assigned", new_status: "on_the_way" } as const;
    expect(describeEvent({ event: "ticket.status_changed", ...change })).toBe(
      "Texnik təyin edildi → Yolda",
    );
  });

  test("names other events and keeps unknown ones", () => {
    const none = { old_status: null, new_status: null };
    expect(describeEvent({ event: "ticket.note", ...none })).toBe("Qeyd əlavə edildi");
    expect(describeEvent({ event: "toString", ...none })).toBe("toString");
  });
});
```
