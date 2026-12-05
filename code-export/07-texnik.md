# Texnik paneli

## İstinadlar (kod burada təkrarlanmır)

Bu fayldakı kodun birbaşa və ya dolayı istifadə etdiyi, başqa faylda yerləşən kod:

- [01-ortaq.md](01-ortaq.md): `components/action-form.tsx`, `components/nav-link.tsx`, `components/panel-shell.tsx`, `components/sidebar-menu.tsx`, `components/ticket-files.tsx`, `lib/admin/sections.ts`, `lib/auth/actions.ts`, `lib/auth/load-user.ts`, `lib/auth/session.ts`, `lib/auth/types.ts`, `lib/env.ts`, `lib/forms.ts`, `lib/i18n/az-tech.ts`, `lib/i18n/az-tickets.ts`, `lib/i18n/az.ts`, `lib/rbac/permissions.ts`, `lib/supabase/admin.ts`, `lib/supabase/cookies.ts`, `lib/supabase/server.ts`, `lib/tickets/actions.ts`, `lib/tickets/file-rules.ts`, `lib/tickets/perform.ts`, `lib/tickets/status.ts`
- [08-verilenler-bazasi.md](08-verilenler-bazasi.md): `lib/supabase/database.types.ts`

## `app/tech/[id]/page.tsx`

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { TicketFiles } from "@/components/ticket-files";
import { requirePermission } from "@/lib/auth/session";
import { isUuid } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azTech } from "@/lib/i18n/az-tech";
import { azTickets, formatDateTime } from "@/lib/i18n/az-tickets";
import { createClient } from "@/lib/supabase/server";
import { ticketAction } from "@/lib/tickets/actions";
import { MAX_TEXT } from "@/lib/tickets/perform";
import { mapUrl, technicianActions, telHref } from "../helpers";
import styles from "../tech.module.css";

export default async function TechTicketPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("tickets.work");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: ticket, error } = await supabase
    .from("tickets")
    .select(
      "number, status, technician_id, fault_type, description, contact_phone, work_done, created_at, customers(name, address, phone, lat, lng), equipment(code, model)",
    )
    .eq("id", id)
    // Someone with tickets.view could read another technician's ticket.
    .eq("technician_id", user.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error("Could not read the ticket", { cause: error });
  if (!ticket) notFound();

  const { customers: store, equipment } = ticket;
  const seen = { status: ticket.status, technicianId: ticket.technician_id };

  return (
    <div className={styles.page}>
      <Link href="/tech">{az.common.back}</Link>
      <div className={styles.head}>
        <h1>
          {azTickets.number} {ticket.number}
        </h1>
        <span className="badge">{azTickets.statuses[ticket.status]}</span>
      </div>
      {ticket.status === "awaiting_confirmation" && (
        <p className="success">{azTech.awaitingConfirmation}</p>
      )}

      <h2>{store.name}</h2>
      <p>{store.address}</p>
      <div className={styles.stack}>
        <a className="button secondary" href={mapUrl(store)} target="_blank" rel="noreferrer">
          {azTech.map}
        </a>
        <a className="button secondary" href={telHref(ticket.contact_phone)}>
          {azTickets.contactPhone}: {ticket.contact_phone}
        </a>
        {store.phone && (
          <a className="button secondary" href={telHref(store.phone)}>
            {azTech.storePhone}: {store.phone}
          </a>
        )}
      </div>

      <h2>{azTickets.fault}</h2>
      <p>{azTickets.faults[ticket.fault_type]}</p>
      {ticket.description && <p className={styles.text}>{ticket.description}</p>}
      <p>
        {azTickets.equipment}: <strong>{equipment.code}</strong> {equipment.model}
      </p>
      <p className="muted">
        {azTickets.openedAt}: {formatDateTime(ticket.created_at)}
      </p>

      <h2>{azTickets.files}</h2>
      <TicketFiles ticketId={id} />

      {ticket.work_done && (
        <>
          <h2>{azTickets.workDone}</h2>
          <p className={styles.text}>{ticket.work_done}</p>
        </>
      )}

      <div className={styles.stack}>
        {technicianActions(seen, user).map((action) => (
          <ActionForm
            // A new form for each status, so input and messages do not carry over.
            key={`${action}:${ticket.status}`}
            action={ticketAction.bind(null, id, action, seen)}
            submitLabel={azTickets.actions[action]}
            buttonClassName={action === "wait_parts" ? "secondary" : undefined}
          >
            {action === "finish" && (
              <label>
                {azTickets.workDone}
                <textarea name="text" rows={4} maxLength={MAX_TEXT} required />
              </label>
            )}
            {action === "wait_parts" && (
              <label>
                {azTech.part} {az.common.optional}
                <input name="text" maxLength={MAX_TEXT} />
              </label>
            )}
          </ActionForm>
        ))}
      </div>
    </div>
  );
}
```

## `app/tech/helpers.ts`

```ts
import type { CurrentUser } from "@/lib/auth/types";
import {
  availableActions,
  TICKET_ACTIONS,
  type TicketAction,
  type TicketState,
} from "@/lib/tickets/status";

/** The steps of the assigned technician; other actions the user may have belong to dispatch. */
export const technicianActions = (ticket: TicketState, user: CurrentUser): TicketAction[] =>
  availableActions(ticket, user).filter((action) => "ownOnly" in TICKET_ACTIONS[action]);

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** A map search for the store's coordinates, or for its address when it has none. */
export function mapUrl(store: { address: string; lat: number | null; lng: number | null }) {
  const place =
    store.lat !== null && store.lng !== null ? `${store.lat},${store.lng}` : store.address;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
}
```

## `app/tech/layout.tsx`

```tsx
export { PanelShell as default } from "@/components/panel-shell";
```

## `app/tech/page.tsx`

```tsx
import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { azTech } from "@/lib/i18n/az-tech";
import { azTickets, formatDateTime } from "@/lib/i18n/az-tickets";
import { createClient } from "@/lib/supabase/server";
import { OPEN_STATUSES } from "@/lib/tickets/status";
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
  const [open, finished] = await Promise.all([
    // The longest waiting first.
    mine().in("status", OPEN_STATUSES).order("created_at"),
    mine()
      .in("status", ["closed", "cancelled"])
      .order("updated_at", { ascending: false })
      .limit(FINISHED_LIMIT),
  ]);
  const error = open.error ?? finished.error;
  if (error) throw new Error("Could not read the tickets", { cause: error });

  const list = (tickets: NonNullable<typeof open.data>) => (
    <ul className={styles.list}>
      {tickets.map((t) => (
        <li key={t.id}>
          <Link href={`/tech/${t.id}`} className={`card ${styles.ticket}`}>
            <span className={styles.head}>
              <strong>
                {azTickets.number} {t.number}
              </strong>
              <span className="badge">{azTickets.statuses[t.status]}</span>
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
```

## `app/tech/tech.module.css`

```css
/* Phone first: one narrow column, large tap targets. */
.page {
  max-width: 28rem;
  margin: 0 auto;
  overflow-wrap: anywhere;
}

.list,
.stack {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.list {
  padding: 0;
  list-style: none;
}

.ticket {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin: 0;
  color: inherit;
  text-decoration: none;
}

.head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.text {
  white-space: pre-wrap;
}

.stack a,
.stack button {
  min-height: 3.25rem;
  font-size: 1.1rem;
  text-align: center;
}

.stack form button {
  flex: 1;
}
```

## `tests/unit/tech.test.ts`

```ts
// The technician pages: only the own tickets, and the right buttons on them.
import { isValidElement, type ReactNode } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import TechTicketPage from "@/app/tech/[id]/page";
import { mapUrl, technicianActions, telHref } from "@/app/tech/helpers";
import TechPage from "@/app/tech/page";
import { ActionForm } from "@/components/action-form";
import { PERMISSIONS, ROLE_PERMISSIONS, type Permission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";
import { OPEN_STATUSES, TICKET_STATUSES, type TicketStatus } from "@/lib/tickets/status";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const ME = "a0000000-0000-4000-8000-000000000004";
const ID = "b0000000-0000-4000-8000-000000000005";
const NOT_FOUND = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };

type Call = [method: string, ...args: unknown[]];

/** Ticket queries are recorded; each is answered with the same response. */
function use(
  response: { data?: unknown; error?: unknown },
  permissions: readonly Permission[] = ROLE_PERMISSIONS.technician,
) {
  const queries: Call[][] = [];
  vi.mocked(createClient).mockResolvedValue({
    auth: { getUser: async () => ({ data: { user: { id: ME } }, error: null }) },
    rpc: async () => ({ data: permissions, error: null }),
    from: (table: string) => {
      if (table === "profiles") {
        const data = { full_name: "Test", phone: null, is_active: true, deleted_at: null };
        return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data }) }) }) };
      }
      const calls: Call[] = [];
      queries.push(calls);
      const result = { data: null, error: null, ...response };
      const builder: object = new Proxy(
        {},
        {
          get: (_, method: string) =>
            method === "then"
              ? (resolve: (value: unknown) => void) => resolve(result)
              : (...args: unknown[]) => {
                  calls.push([method, ...args]);
                  return builder;
                },
        },
      );
      return builder;
    },
  } as never);
  return queries;
}

const detail = (id = ID) => TechTicketPage({ params: Promise.resolve({ id }) });

const ticket = (status: TicketStatus) => ({
  number: 1005,
  status,
  technician_id: ME,
  fault_type: "leaking",
  description: null,
  contact_phone: "+994501110001",
  work_done: null,
  created_at: "2026-12-04T08:00:00Z",
  customers: { name: "Market", address: "Bakı", phone: null, lat: null, lng: null },
  equipment: { code: "AZ-000002", model: null },
});

/** The keys of the ActionForms in a rendered tree. */
function formKeys(node: ReactNode): string[] {
  if (Array.isArray(node)) return node.flatMap(formKeys);
  if (!isValidElement<{ children?: ReactNode }>(node)) return [];
  return node.type === ActionForm ? [String(node.key)] : formKeys(node.props.children);
}

beforeEach(() => {
  vi.mocked(createClient).mockReset();
});

test("the list reads only the own tickets: the open ones and the last 20 finished", async () => {
  const queries = use({ data: [] });
  await TechPage();
  expect(queries).toHaveLength(2);
  for (const calls of queries) {
    expect(calls).toContainEqual(["eq", "technician_id", ME]);
    expect(calls).toContainEqual(["is", "deleted_at", null]);
  }
  expect(queries[0]).toContainEqual(["in", "status", OPEN_STATUSES]);
  expect(queries[1]).toContainEqual(["in", "status", ["closed", "cancelled"]]);
  expect(queries[1]).toContainEqual(["limit", 20]);
});

test("a failed read is an error, not an empty page", async () => {
  use({ error: { message: "down" } });
  await expect(TechPage()).rejects.toThrow("Could not read the tickets");
  await expect(detail()).rejects.toThrow("Could not read the ticket");
});

test("without tickets.work both pages are a 404 and no ticket is read", async () => {
  const queries = use(
    { data: [] },
    PERMISSIONS.filter((p) => p !== "tickets.work"),
  );
  await expect(TechPage()).rejects.toMatchObject(NOT_FOUND);
  await expect(detail()).rejects.toMatchObject(NOT_FOUND);
  expect(queries).toEqual([]);
});

describe("one ticket", () => {
  test("an id that is not a uuid is a 404", async () => {
    const queries = use({});
    await expect(detail("1005")).rejects.toMatchObject(NOT_FOUND);
    expect(queries).toEqual([]);
  });

  test("is a 404 unless it is the user's own and not deleted", async () => {
    // Someone else's, an unknown and a deleted ticket are all simply not returned.
    const queries = use({ data: null }, PERMISSIONS);
    await expect(detail()).rejects.toMatchObject(NOT_FOUND);
    expect(queries[0]).toContainEqual(["eq", "id", ID]);
    expect(queries[0]).toContainEqual(["eq", "technician_id", ME]);
    expect(queries[0]).toContainEqual(["is", "deleted_at", null]);
  });

  test.each([
    ["assigned", ["depart:assigned"]],
    ["in_repair", ["wait_parts:in_repair", "finish:in_repair"]],
    ["awaiting_confirmation", []],
  ] as const)("that is %s has the forms %o", async (status, keys) => {
    use({ data: ticket(status) });
    expect(formKeys(await detail())).toEqual(keys);
  });
});

test("only the technician's steps are offered, even to someone with every permission", () => {
  const user = { id: ME, fullName: "Test", phone: null, permissions: new Set(PERMISSIONS) };
  const offered = TICKET_STATUSES.flatMap((status) =>
    technicianActions({ status, technicianId: ME }, user),
  );
  expect(offered).toEqual(["depart", "start_repair", "wait_parts", "finish", "resume"]);
  expect(technicianActions({ status: "assigned", technicianId: "other" }, user)).toEqual([]);
});

test("phone links keep only digits and the plus", () => {
  expect(telHref("+994 (12) 555-00-01")).toBe("tel:+994125550001");
});

test("the map link uses the coordinates, else the address", () => {
  const url = "https://www.google.com/maps/search/?api=1&query=";
  const store = { address: "Bakı, Təbriz küç. 15 & 17", lat: 40.4093, lng: 49.8671 };
  expect(mapUrl(store)).toBe(`${url}40.4093%2C49.8671`);
  expect(mapUrl({ ...store, lng: null })).toBe(`${url}${encodeURIComponent(store.address)}`);
  expect(mapUrl({ ...store, lat: 0, lng: 0 })).toBe(`${url}0%2C0`);
});
```
