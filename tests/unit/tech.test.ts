// The technician pages: only the own tickets, and the right buttons on them.
import { isValidElement, type ReactNode } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import TechTicketPage from "@/app/tech/[id]/page";
import TechPage from "@/app/tech/page";
import { TelegramCard } from "@/app/tech/telegram-card";
import { ActionForm } from "@/components/action-form";
import { mapUrl, telHref } from "@/lib/links";
import { PERMISSIONS, ROLE_PERMISSIONS, type Permission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";
import {
  OPEN_STATUSES,
  technicianActions,
  TICKET_STATUSES,
  type TicketStatus,
} from "@/lib/tickets/status";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const ME = "a0000000-0000-4000-8000-000000000004";
const ID = "b0000000-0000-4000-8000-000000000005";
const NOT_FOUND = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };

type Call = [method: string, ...args: unknown[]];

/** Ticket queries are recorded; each is answered with the same response. */
function use(
  response: { data?: unknown; error?: unknown },
  permissions: readonly Permission[] = ROLE_PERMISSIONS.technician,
  chatId: string | null = null,
) {
  const queries: Call[][] = [];
  vi.mocked(createClient).mockResolvedValue({
    auth: { getUser: async () => ({ data: { user: { id: ME } }, error: null }) },
    rpc: async () => ({ data: permissions, error: null }),
    from: (table: string) => {
      if (table === "profiles") {
        const data = {
          full_name: "Test",
          phone: null,
          is_active: true,
          deleted_at: null,
          telegram_chat_id: chatId,
        };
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

/** The props of the Telegram card in a rendered tree. */
function cards(node: ReactNode): unknown[] {
  if (Array.isArray(node)) return node.flatMap(cards);
  if (!isValidElement<{ children?: ReactNode }>(node)) return [];
  return node.type === TelegramCard ? [node.props] : cards(node.props.children);
}

/** The keys of the ActionForms in a rendered tree. */
function formKeys(node: ReactNode): string[] {
  if (Array.isArray(node)) return node.flatMap(formKeys);
  if (!isValidElement<{ children?: ReactNode }>(node)) return [];
  return node.type === ActionForm ? [String(node.key)] : formKeys(node.props.children);
}

beforeEach(() => {
  vi.mocked(createClient).mockReset();
  vi.stubEnv("TELEGRAM_BOT_USERNAME", "");
});

test("without a bot there is no Telegram card", async () => {
  use({ data: [] });
  expect(cards(await TechPage())).toEqual([]);
});

test.each([
  [null, false],
  ["777", true],
])("with a bot the card shows chat %s as connected: %s", async (chatId, connected) => {
  vi.stubEnv("TELEGRAM_BOT_USERNAME", "qr_test_bot");
  use({ data: [] }, ROLE_PERMISSIONS.technician, chatId);
  expect(cards(await TechPage())).toEqual([{ connected }]);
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
