// The outbox, the Telegram connect codes and claim_outbox: the server only.
import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import { expectDenied, MARK, must, PERSONA_NAMES, type World } from "../fixtures";

export function notificationTests(world: () => World) {
  describe.each([...PERSONA_NAMES, "anon" as const])("notifications as %s", (actor) => {
    const client = () => (actor === "anon" ? world().anon : world().user[actor].client);

    test("cannot read or write the outbox or the Telegram codes", async () => {
      const w = world();
      const db = client();
      const link = w.user.technician.id;
      const state = async () => [
        must(await w.admin.from("outbox").select("*").eq("event", `${MARK}.fixture`)),
        must(await w.admin.from("telegram_links").select("*").eq("user_id", link)),
      ];
      const before = await state();
      expect(before.map((rows) => rows?.length)).toEqual([1, 1]);

      expectDenied(await db.from("outbox").select("*"));
      expectDenied(
        await db
          .from("outbox")
          .insert({ event: `${MARK}.forged`, channel: "telegram", payload: {} }),
      );
      expectDenied(
        await db.from("outbox").update({ status: "pending" }).eq("event", `${MARK}.fixture`),
      );
      expectDenied(await db.from("outbox").delete().eq("event", `${MARK}.fixture`));

      expectDenied(await db.from("telegram_links").select("*"));
      expectDenied(
        await db.from("telegram_links").insert({
          user_id: w.user.admin.id,
          code: `${MARK}-forged`,
          expires_at: "2099-01-01T00:00:00Z",
        }),
      );
      expectDenied(
        await db.from("telegram_links").update({ code: `${MARK}-tampered` }).eq("user_id", link),
      );
      expectDenied(await db.from("telegram_links").delete().eq("user_id", link));

      expect(await state()).toEqual(before);
    });

    test("cannot call claim_outbox", async () => {
      // A limit of 0 claims nothing, so neither call disturbs the database.
      expect(must(await world().admin.rpc("claim_outbox", { p_limit: 0 }))).toEqual([]);
      expectDenied(await client().rpc("claim_outbox", { p_limit: 0 }));
    });
  });

  // The local database may hold other pending messages. Ours are older than any of them and
  // each call asks for one row, so nobody else's row is ever claimed.
  test("claim_outbox hands a due message out once", async () => {
    const { admin } = world();
    const run = randomUUID();
    const row = (name: string, year: number, status = "pending", due = "2000-01-01") => ({
      event: `${MARK}.${name}`,
      channel: "telegram",
      payload: { run },
      status,
      created_at: `${year}-01-01T00:00:00Z`,
      next_attempt_at: `${due}T00:00:00Z`,
    });
    const claim = async () =>
      must(await admin.rpc("claim_outbox", { p_limit: 1 })) as {
        event: string;
        status: string;
        attempts: number;
        next_attempt_at: string;
      }[];

    try {
      must(
        await admin.from("outbox").insert([
          row("not-due", 1990, "pending", "2099-01-01"),
          row("sent", 1991, "sent"),
          row("skipped", 1992, "skipped"),
          row("failed", 1993, "failed"),
          row("due", 1994),
          row("next", 1995),
        ]),
      );

      const first = await claim();
      expect(first).toMatchObject([{ event: `${MARK}.due`, status: "pending", attempts: 1 }]);
      // The lease: about two minutes during which nobody else gets the row.
      const lease = Date.parse(first[0].next_attempt_at) - Date.now();
      expect(lease).toBeGreaterThan(60_000);
      expect(lease).toBeLessThan(180_000);

      expect(await claim()).toMatchObject([{ event: `${MARK}.next`, attempts: 1 }]);
    } finally {
      must(await admin.from("outbox").delete().eq("payload->>run", run));
    }
  });
}
