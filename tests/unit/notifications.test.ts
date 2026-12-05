// Telegram notifications: the adapter, the sender, the webhook, the cron route and who
// starts a send. Nothing leaves the machine: fetch and the database are stand-ins.
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { GET } from "@/app/api/notifications/route";
import { POST } from "@/app/api/telegram/webhook/route";
import { connectTelegram } from "@/app/tech/actions";
import { requirePermission, requireUser } from "@/lib/auth/session";
import { azNotifications } from "@/lib/i18n/az/notifications";
import { ticketMessage, type MessageTicket } from "@/lib/notifications/message";
import { sendPendingNotifications, sendPendingSafely } from "@/lib/notifications/send";
import { telegramAdapter } from "@/lib/notifications/telegram";
import { createAdminClient } from "@/lib/supabase/admin";
import { ticketAction } from "@/lib/tickets/actions";
import { performTicketAction } from "@/lib/tickets/perform";

vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ requireUser: vi.fn(), requirePermission: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));
vi.mock("@/lib/tickets/perform", () => ({ performTicketAction: vi.fn(), MAX_TEXT: 2000 }));

const TOKEN = "123:secret-token";
const TICKET = "b0000000-0000-4000-8000-000000000005";
const TECH = "a0000000-0000-4000-8000-000000000004";

const ticket: MessageTicket & { status: string; technician_id: string | null } = {
  number: 1005,
  status: "assigned",
  technician_id: TECH,
  fault_type: "leaking",
  description: "<b>*su*</b>",
  contact_phone: "+994501110001",
  customers: { name: "Market", address: "Bakı" },
  equipment: { code: "AZ-000002", model: "X1" },
};

const fetchMock = vi.fn();
const reply = (status: number, body: object = { ok: status === 200 }) =>
  new Response(JSON.stringify(body), { status });
/** The bodies of the messages given to Telegram. */
const sent = () => fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body));

type Call = [method: string, ...args: unknown[]];
interface Query {
  table: string;
  calls: Call[];
}
interface Answer {
  data?: unknown;
  error?: unknown;
}

const has = (query: Query, method: string) => query.calls.some(([name]) => name === method);
const argsOf = (query: Query, method: string) =>
  query.calls.find(([name]) => name === method)?.[1];

/** Records every query; `answer` and `rpcs` decide what comes back. */
function useDb(answer: (query: Query) => Answer = () => ({}), rpcs: Record<string, Answer> = {}) {
  const queries: Query[] = [];
  const rpc = vi.fn(async (name: string) => ({ data: null, error: null, ...rpcs[name] }));
  const from = (table: string) => {
    const query: Query = { table, calls: [] };
    queries.push(query);
    const builder: object = new Proxy(
      {},
      {
        get: (_, method: string) =>
          method === "then"
            ? (resolve: (value: unknown) => void) =>
                resolve({ data: null, error: null, ...answer(query) })
            : (...args: unknown[]) => {
                query.calls.push([method, ...args]);
                return builder;
              },
      },
    );
    return builder;
  };
  vi.mocked(createAdminClient).mockReturnValue({ rpc, from } as never);
  return { queries, rpc };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockImplementation(async () => reply(200));
  vi.stubEnv("TELEGRAM_BOT_TOKEN", TOKEN);
  vi.stubEnv("TELEGRAM_BOT_USERNAME", "qr_test_bot");
  vi.stubEnv("TELEGRAM_ADMIN_CHAT_ID", "-100500");
  vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "hook-secret");
  vi.stubEnv("CRON_SECRET", "cron-secret");
  vi.stubEnv("APP_URL", "https://servis.example/");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("the Telegram adapter", () => {
  const send = () =>
    telegramAdapter(TOKEN).send(
      { event: "ticket.created", ticketId: TICKET, text: "<b>hi</b>" },
      { chatId: "42" },
    );

  test("sends plain text with a time limit", async () => {
    expect(await send()).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`https://api.telegram.org/bot${TOKEN}/sendMessage`);
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(sent()[0]).toMatchObject({ chat_id: "42", text: "<b>hi</b>" });
    expect(sent()[0]).not.toHaveProperty("parse_mode");
  });

  test("429 says how long to wait", async () => {
    fetchMock.mockResolvedValue(reply(429, { parameters: { retry_after: 17 } }));
    expect(await send()).toMatchObject({ ok: false, retry: true, retryAfterSeconds: 17 });
  });

  test.each([
    [400, false],
    [403, false],
    [401, true],
    [500, true],
    [502, true],
  ])("%i: retry is %s", async (status, retry) => {
    fetchMock.mockResolvedValue(reply(status, { description: `no (${TOKEN})` }));
    expect(await send()).toEqual({ ok: false, retry, error: `telegram ${status}: no (***)` });
  });

  test("a network error is retried, and its message (it may hold the token) is dropped", async () => {
    fetchMock.mockRejectedValue(new TypeError(`cannot reach /bot${TOKEN}/sendMessage`));
    expect(await send()).toEqual({ ok: false, retry: true, error: "network: TypeError" });
  });

  test("an answer that is not JSON is still an answer", async () => {
    fetchMock.mockResolvedValue(new Response("<html>", { status: 502 }));
    expect(await send()).toMatchObject({ ok: false, retry: true });
  });
});

describe("the message", () => {
  test("holds what is needed to act, and the link", () => {
    const text = ticketMessage("ticket.created", ticket, "https://servis.example/x");
    for (const part of [
      "1005",
      "Market",
      "Bakı",
      "AZ-000002, X1",
      "Su axıdır",
      "<b>*su*</b>",
      "+994501110001",
      "https://servis.example/x",
    ]) {
      expect(text).toContain(part);
    }
  });

  test("a long description is cut far below Telegram's limit", () => {
    const text = ticketMessage("ticket.assigned", { ...ticket, description: "😀".repeat(2000) });
    expect(text).toContain(`${"😀".repeat(500)}…`);
    expect(text.length).toBeLessThan(2000);
  });
});

describe("the sender", () => {
  const row = (extra: object = {}) => ({
    id: "row-1",
    event: "ticket.assigned",
    attempts: 1,
    created_at: "2026-12-05T08:00:00Z",
    payload: { ticket_id: TICKET, technician_id: TECH },
    ...extra,
  });

  function use({
    rows = [row()] as object[],
    found = ticket as object | null,
    chatId = "777" as string | null,
    technicians = [{ id: TECH }],
    newer = [] as object[],
  } = {}) {
    return useDb(
      (query) => {
        if (query.table === "tickets") return { data: found };
        if (query.table === "profiles") return { data: { telegram_chat_id: chatId } };
        // The look for a later assignment; everything else on the outbox is a write.
        if (has(query, "gt")) return { data: newer };
        return { data: [{ id: "row-1" }] };
      },
      { claim_outbox: { data: rows }, assignable_technicians: { data: technicians } },
    );
  }

  /** What was written on the outbox rows. */
  const written = (queries: Query[]) =>
    queries
      .filter((q) => q.table === "outbox" && has(q, "update"))
      .map((q) => argsOf(q, "update"));

  test("without a bot token nothing is claimed", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    await sendPendingNotifications();
    expect(createAdminClient).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("a new ticket goes to the admin group", async () => {
    const { queries } = use({
      rows: [row({ event: "ticket.created" })],
      found: { ...ticket, status: "new" },
    });
    await sendPendingNotifications();
    expect(sent()[0].chat_id).toBe("-100500");
    expect(sent()[0].text).toContain(`https://servis.example/admin/requests/${TICKET}`);
    expect(queries[0].calls).toContainEqual(["is", "deleted_at", null]);
    expect(written(queries)).toEqual([{ status: "sent", last_error: null }]);
  });

  test("an assignment goes to the technician", async () => {
    use();
    await sendPendingNotifications();
    expect(sent()[0].chat_id).toBe("777");
    expect(sent()[0].text).toContain(`https://servis.example/tech/${TICKET}`);
  });

  test("without APP_URL there is no link", async () => {
    vi.stubEnv("APP_URL", "");
    use();
    await sendPendingNotifications();
    expect(sent()[0].text).not.toContain("http");
  });

  test.each([
    ["handled", { found: null }],
    ["handled", { found: { ...ticket, status: "closed" } }],
    ["handled", { found: { ...ticket, status: "cancelled" } }],
    ["handled", { found: { ...ticket, status: "awaiting_confirmation" } }],
    ["handled", { rows: [row({ event: "ticket.created" })] }],
    ["superseded", { newer: [{ id: "row-2" }] }],
    ["reassigned", { found: { ...ticket, technician_id: "someone-else" } }],
    ["technician_unavailable", { technicians: [] }],
    ["unknown_event", { rows: [row({ event: "ticket.closed" })] }],
  ])("skips: %s", async (reason, setup) => {
    const { queries } = use(setup);
    await sendPendingNotifications();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(written(queries)).toEqual([{ status: "skipped", last_error: reason }]);
  });

  test("a new ticket waits for the admin group without using up an attempt", async () => {
    vi.stubEnv("TELEGRAM_ADMIN_CHAT_ID", "");
    const { queries } = use({
      rows: [row({ event: "ticket.created" })],
      found: { ...ticket, status: "new" },
    });
    await sendPendingNotifications();
    expect(written(queries)).toEqual([
      {
        status: "pending",
        last_error: "no_admin_chat",
        attempts: 0,
        next_attempt_at: expect.any(String),
      },
    ]);
  });

  test("a technician without a chat is 'failed: not_connected'", async () => {
    const { queries } = use({ chatId: null });
    await sendPendingNotifications();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(written(queries)).toEqual([{ status: "failed", last_error: "not_connected" }]);
  });

  test.each([
    [1, undefined, 60],
    [2, undefined, 300],
    [3, undefined, 900],
    [4, undefined, 3600],
    [1, 600, 600],
  ])("attempt %i (retry_after %s) waits %i s", async (attempts, retry_after, seconds) => {
    vi.useFakeTimers({ now: new Date("2026-12-05T08:00:00Z") });
    fetchMock.mockResolvedValue(reply(retry_after ? 429 : 500, { parameters: { retry_after } }));
    const { queries } = use({ rows: [row({ attempts })] });
    await sendPendingNotifications();
    vi.useRealTimers();
    expect(written(queries)[0]).toMatchObject({
      status: "pending",
      next_attempt_at: new Date(Date.parse("2026-12-05T08:00:00Z") + seconds * 1000).toISOString(),
    });
  });

  test.each([
    [5, 500],
    [1, 403],
  ])("attempt %i answered %i is the end", async (attempts, status) => {
    fetchMock.mockResolvedValue(reply(status));
    const { queries } = use({ rows: [row({ attempts })] });
    await sendPendingNotifications();
    expect(written(queries)[0]).toMatchObject({ status: "failed" });
  });

  test("one bad row, or a failed write, does not stop the others", async () => {
    let reads = 0;
    let writes = 0;
    const { queries } = useDb(
      (query) => {
        if (query.table === "tickets") {
          return ++reads === 1 ? { error: { message: "down" } } : { data: ticket };
        }
        if (query.table === "profiles") return { data: { telegram_chat_id: "777" } };
        if (has(query, "gt")) return { data: [] };
        return ++writes === 1 ? { error: { message: "down" } } : { data: [{ id: "row" }] };
      },
      {
        claim_outbox: { data: [row(), row({ id: "row-2" })] },
        assignable_technicians: { data: [{ id: TECH }] },
      },
    );
    await sendPendingNotifications();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(written(queries)).toMatchObject([
      { status: "pending", last_error: "internal" },
      { status: "sent" },
    ]);
    expect(console.error).toHaveBeenCalledTimes(2);
  });

  test("a failed claim is an error, which the safe form only logs", async () => {
    useDb(undefined, { claim_outbox: { error: { message: "down" } } });
    await expect(sendPendingNotifications()).rejects.toThrow("Could not claim the outbox");
    await expect(sendPendingSafely()).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalled();
  });
});

describe("after a ticket action", () => {
  const act = () =>
    ticketAction(TICKET, "accept", { status: "new", technicianId: null }, {}, new FormData());

  beforeEach(() => {
    vi.mocked(requireUser).mockResolvedValue({ id: TECH } as never);
  });

  test("a change is sent after the response", async () => {
    vi.mocked(performTicketAction).mockResolvedValue({ ok: "saved" });
    await act();
    expect(revalidatePath).toHaveBeenCalled();
    expect(after).toHaveBeenCalledExactlyOnceWith(sendPendingSafely);
  });

  test("a refusal sends nothing", async () => {
    vi.mocked(performTicketAction).mockResolvedValue({ error: "no" });
    await act();
    expect(after).not.toHaveBeenCalled();
  });
});

describe("the cron route", () => {
  const call = (authorization?: string) =>
    GET(
      new Request("http://localhost/api/notifications", {
        headers: authorization ? { authorization } : {},
      }),
    );

  test.each([undefined, "cron-secret", "Bearer wrong", "Bearer cron-secret2"])(
    "refuses %s",
    async (authorization) => {
      expect((await call(authorization)).status).toBe(401);
      expect(createAdminClient).not.toHaveBeenCalled();
    },
  );

  test("refuses everything while the secret is unset", async () => {
    vi.stubEnv("CRON_SECRET", "");
    for (const header of ["Bearer ", "Bearer undefined"]) {
      expect((await call(header)).status).toBe(401);
    }
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  test("with the secret it sends", async () => {
    const { rpc } = useDb(undefined, { claim_outbox: { data: [] } });
    expect((await call("Bearer cron-secret")).status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("claim_outbox", { p_limit: 10 });
  });

  test("says so when it could not", async () => {
    useDb(undefined, { claim_outbox: { error: { message: "down" } } });
    expect((await call("Bearer cron-secret")).status).toBe(500);
  });
});

describe("connecting a technician", () => {
  test("the button makes a 15 minute code for the signed-in user and opens the bot", async () => {
    vi.mocked(requirePermission).mockResolvedValue({ id: TECH } as never);
    const { queries } = useDb();
    const error = await connectTelegram().catch((e: { digest: string }) => e);
    expect(requirePermission).toHaveBeenCalledWith("tickets.work");
    const stored = argsOf(queries[0], "upsert") as Record<string, string>;
    expect(queries[0].table).toBe("telegram_links");
    expect(stored.user_id).toBe(TECH);
    expect(stored.code).toMatch(/^[A-Za-z0-9_-]{32}$/);
    const minutes = (Date.parse(stored.expires_at) - Date.now()) / 60_000;
    expect(minutes).toBeGreaterThan(14.9);
    expect(minutes).toBeLessThanOrEqual(15);
    expect((error as { digest: string }).digest).toContain(
      `https://t.me/qr_test_bot?start=${stored.code}`,
    );
  });

  test("a code that cannot be stored is an error message, not a redirect", async () => {
    vi.mocked(requirePermission).mockResolvedValue({ id: TECH } as never);
    useDb(() => ({ error: { message: "down" } }));
    expect(await connectTelegram()).toHaveProperty("error");
  });

  const start = { message: { text: "/start abc_DEF-1", chat: { id: 555, type: "private" } } };
  const hook = (body: unknown = start, secret: string | null = "hook-secret") =>
    POST(
      new Request("http://localhost/api/telegram/webhook", {
        method: "POST",
        headers: secret === null ? {} : { "x-telegram-bot-api-secret-token": secret },
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
    );

  function use({ link = { user_id: TECH } as object | null, active = true } = {}) {
    return useDb((query) => {
      if (query.table === "telegram_links") return { data: link };
      if (query.table === "profiles") return { data: active ? [{ id: TECH }] : [] };
      return {};
    });
  }

  test.each([null, "", "wrong"])("secret %s is refused", async (secret) => {
    expect((await hook(start, secret)).status).toBe(401);
    expect(createAdminClient).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("an unset secret refuses everything", async () => {
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "");
    expect((await hook(start, "")).status).toBe(401);
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  const message = (text: unknown, chat: object = { id: 555, type: "private" }) => ({
    message: { text, chat },
  });

  test.each([
    ["not JSON", "{"],
    ["null", null],
    ["no message", { edited_message: start.message }],
    ["a group", message("/start abc", { id: -5, type: "group" })],
    ["a chat id that is not a number", message("/start abc", { id: "555", type: "private" })],
    ["no code", message("/start")],
    ["other text", message("hello")],
    ["forbidden characters", message("/start a,b")],
    ["a code that is too long", message(`/start ${"a".repeat(65)}`)],
    ["text that is not a string", message(["/start abc"])],
  ])("ignores %s with a 200", async (_, body) => {
    expect((await hook(body)).status).toBe(200);
    expect(createAdminClient).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("a valid code stores the chat, requeues what waited and confirms", async () => {
    const { queries } = use();
    expect((await hook()).status).toBe(200);
    const [link, profile, outbox] = queries;

    // The code is used up by the same query that reads it, and only while it is valid.
    expect(has(link, "delete")).toBe(true);
    expect(link.calls).toContainEqual(["eq", "code", "abc_DEF-1"]);
    expect(link.calls).toContainEqual(["gt", "expires_at", expect.any(String)]);

    expect(argsOf(profile, "update")).toEqual({ telegram_chat_id: "555" });
    expect(profile.calls).toContainEqual(["eq", "id", TECH]);
    expect(profile.calls).toContainEqual(["eq", "is_active", true]);
    expect(profile.calls).toContainEqual(["is", "deleted_at", null]);

    expect(argsOf(outbox, "update")).toMatchObject({ status: "pending", attempts: 0 });
    expect(outbox.calls).toContainEqual(["eq", "status", "failed"]);
    expect(outbox.calls).toContainEqual(["eq", "payload->>technician_id", TECH]);

    expect(after).toHaveBeenCalledExactlyOnceWith(sendPendingSafely);
    expect(sent()).toMatchObject([{ chat_id: "555", text: azNotifications.connected }]);
  });

  test.each([
    ["unknown or expired", { link: null }, 1],
    ["of a deactivated or archived user", { active: false }, 2],
  ])("a code %s connects nothing", async (_, setup, count) => {
    const { queries } = use(setup);
    expect((await hook()).status).toBe(200);
    expect(queries).toHaveLength(count);
    expect(after).not.toHaveBeenCalled();
    expect(sent()).toMatchObject([{ chat_id: "555", text: azNotifications.invalidLink }]);
  });

  test("a database error asks Telegram to try again", async () => {
    useDb(() => ({ error: { message: "down" } }));
    expect((await hook()).status).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
