// The ticket functions of the database and the code on top of them (lib/tickets), against
// the local Supabase.
import { randomBytes, randomUUID } from "node:crypto";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import type { CurrentUser } from "@/lib/auth/types";
import { azTickets } from "@/lib/i18n/az/tickets";
import { createTicket } from "@/lib/tickets/create";
import { TICKET_BUCKET } from "@/lib/tickets/file-rules";
import { performTicketAction, type ActionData } from "@/lib/tickets/perform";
import type { TicketAction } from "@/lib/tickets/status";
import { loadEnv } from "../env";
import {
  expectDenied,
  must,
  PERMISSIONS_OF,
  removeOutbox,
  SIGNED_IN,
  type SignedIn,
  type World,
} from "../fixtures";

export function workflowTests(world: () => World) {
  describe("ticket workflow", () => {
    let token: string;

    beforeAll(async () => {
      const env = loadEnv();
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", env.url);
      vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", env.serviceRoleKey);
      const fridge = must(
        await world()
          .admin.from("equipment")
          .select("qr_token")
          .eq("id", world().equipment.free)
          .single(),
      ) as { qr_token: string };
      token = fridge.qr_token;
    });

    afterEach(async () => {
      const { admin, equipment } = world();
      const tickets = must(
        await admin.from("tickets").select("id").eq("equipment_id", equipment.free),
      ) as { id: string }[];
      const ids = tickets.map((t) => t.id);
      if (!ids.length) return;
      await removeOutbox(admin, ids);
      must(await admin.from("attachments").delete().in("ticket_id", ids));
      must(await admin.from("ticket_events").delete().in("ticket_id", ids));
      must(await admin.from("tickets").delete().in("id", ids));
    });

    const person = (persona: SignedIn): CurrentUser => ({
      id: world().user[persona].id,
      fullName: persona,
      phone: null,
      permissions: new Set(PERMISSIONS_OF[persona]),
    });

    const read = async () =>
      must(
        await world()
          .admin.from("tickets")
          .select("*")
          .eq("equipment_id", world().equipment.free)
          .single(),
      ) as Record<string, string | null> & { id: string };

    const open = async () => {
      const result = await createTicket({
        qrToken: token,
        faultType: "door",
        contactPhone: "050 123 45 67",
      });
      expect(result.ok).toBe(true);
      return (await read()).id;
    };

    /** Performs an action on the ticket as it is now. */
    const act = async (who: CurrentUser, action: TicketAction, data?: ActionData) => {
      const row = await read();
      const seen = { status: row.status as never, technicianId: row.technician_id };
      return performTicketAction(who, row.id, action, seen, data);
    };

    const history = async (ticketId: string) =>
      must(
        await world()
          .admin.from("ticket_events")
          .select("event, old_status, new_status, actor_id, note")
          .eq("ticket_id", ticketId)
          .order("created_at"),
      );

    test("creating records the store, the phone, the files and the first event", async () => {
      const result = await createTicket({
        qrToken: token,
        faultType: "not_cooling",
        description: "  warm  ",
        contactPhone: "050 123 45 67",
        files: [
          { type: "image/jpeg", size: 4 },
          { type: "video/mp4", size: 4 },
        ],
      });
      if (!result.ok) throw new Error(result.error);
      const ticket = await read();
      expect(ticket).toMatchObject({
        status: "new",
        customer_id: world().customer.c,
        contact_phone: "+994501234567",
        description: "warm",
        source: "qr",
      });
      expect(Number(ticket.number)).toBe(result.number);
      expect(await history(ticket.id)).toEqual([
        {
          event: "ticket.created",
          old_status: null,
          new_status: "new",
          actor_id: null,
          note: null,
        },
      ]);

      // The signed addresses really accept the files, without a session, into a private bucket.
      expect(result.uploads.map((u) => u.path)).toEqual([
        `tickets/${ticket.id}/1.jpg`,
        `tickets/${ticket.id}/2.mp4`,
      ]);
      const [photo] = result.uploads;
      const uploaded = await world()
        .anon.storage.from(TICKET_BUCKET)
        .uploadToSignedUrl(photo.path, photo.token, new Blob(["jpeg"], { type: "image/jpeg" }), {
          contentType: "image/jpeg",
        });
      expect(uploaded.error).toBeNull();
      try {
        const { anon, user } = world();
        for (const client of [anon, user.staff.client, user.admin.client]) {
          expect((await client.storage.from(TICKET_BUCKET).download(photo.path)).error).not.toBeNull();
        }
      } finally {
        await world().admin.storage.from(TICKET_BUCKET).remove([photo.path]);
      }
    });

    test("a second open ticket for the fridge is refused", async () => {
      await open();
      const second = await createTicket({
        qrToken: token,
        faultType: "other",
        contactPhone: "+994501234567",
      });
      expect(second).toEqual({ ok: false, error: "already_open" });
    });

    test.each([
      ["an unknown fridge", { qrToken: "0".repeat(32) }, "not_found"],
      ["an unknown fault", { faultType: "fire" }, "fault_type"],
      ["a wrong phone", { contactPhone: "12" }, "phone"],
      ["a long description", { description: "a".repeat(2001) }, "description"],
      ["a wrong file type", { files: [{ type: "text/html", size: 4 }] }, "files"],
      ["too big a photo", { files: [{ type: "image/jpeg", size: 11 * 1024 * 1024 }] }, "files"],
      ["too many files", { files: Array(6).fill({ type: "image/jpeg", size: 4 }) }, "files"],
    ])("creating refuses %s", async (_name, change, error) => {
      const result = await createTicket({
        qrToken: token,
        faultType: "other",
        contactPhone: "+994501234567",
        ...change,
      });
      expect(result).toEqual({ ok: false, error });
    });

    test("the whole cycle, with its history", async () => {
      const id = await open();
      const admin = person("admin");
      const technician = person("technician");

      expect(await act(admin, "accept")).toHaveProperty("ok");
      expect(await act(admin, "assign", { technicianId: technician.id })).toHaveProperty("ok");
      expect(await act(technician, "depart")).toHaveProperty("ok");
      expect(await act(technician, "start_repair")).toHaveProperty("ok");
      expect(await act(technician, "wait_parts", { text: "seal" })).toHaveProperty("ok");
      expect(await act(technician, "resume")).toHaveProperty("ok");
      expect(await act(technician, "finish", { text: " " })).toEqual({
        error: azTickets.errors.required.work_done,
      });
      expect(await act(technician, "finish", { text: "new seal" })).toHaveProperty("ok");
      expect(await act(admin, "close")).toHaveProperty("ok");

      const ticket = await read();
      expect(ticket).toMatchObject({
        status: "closed",
        technician_id: technician.id,
        work_done: "new seal",
      });
      for (const stamp of ["accepted_at", "assigned_at", "completed_at", "closed_at"]) {
        expect(ticket[stamp], stamp).not.toBeNull();
      }
      const events = (await history(id)) as { new_status: string; note: string | null }[];
      expect(events.map((e) => e.new_status)).toEqual([
        "new",
        "accepted",
        "assigned",
        "on_the_way",
        "in_repair",
        "waiting_parts",
        "in_repair",
        "awaiting_confirmation",
        "closed",
      ]);
      expect(events[5].note).toBe("seal");
    });

    test("forbidden actions change nothing", async () => {
      const id = await open();
      const admin = person("admin");
      const technician = person("technician");
      const denied = { error: "Bu əməliyyata icazəniz yoxdur." };

      expect(await act(technician, "accept")).toEqual(denied);
      expect(await act(admin, "close")).toEqual({ error: azTickets.errors.notAllowedNow });
      await act(admin, "accept");
      await act(admin, "assign", { technicianId: technician.id });
      const before = await history(id);

      expect(await act(admin, "depart")).toEqual(denied);
      expect(await act(technician, "finish", { text: "x" })).toEqual({
        error: azTickets.errors.notAllowedNow,
      });
      const stale = { status: "accepted" as const, technicianId: null };
      expect(
        await performTicketAction(admin, id, "assign", stale, { technicianId: technician.id }),
      ).toEqual({ error: azTickets.errors.stale });
      expect(await act(admin, "cancel")).toEqual({ error: azTickets.errors.required.reason });
      expect(await performTicketAction(admin, randomUUID(), "note", stale)).toEqual(denied);

      expect(await read()).toMatchObject({ status: "assigned" });
      expect(await history(id)).toEqual(before);
    });

    test("only an active technician can be assigned; the technician can be changed", async () => {
      const w = world();
      await open();
      const admin = person("admin");
      const first = person("technician");
      const second = w.user.otherTechnician.id;
      await act(admin, "accept");

      const unavailable = { error: azTickets.errors.technicianUnavailable };
      expect(await act(admin, "assign", { technicianId: admin.id })).toEqual(unavailable);

      const setActive = async (is_active: boolean) =>
        must(await w.admin.from("profiles").update({ is_active }).eq("id", second));
      try {
        await setActive(false);
        expect(await act(admin, "assign", { technicianId: second })).toEqual(unavailable);
      } finally {
        await setActive(true);
      }

      await act(admin, "assign", { technicianId: first.id });
      await act(first, "depart");
      expect(await act(admin, "assign", { technicianId: first.id })).toEqual({
        error: azTickets.errors.sameTechnician,
      });
      expect(await act(admin, "assign", { technicianId: second })).toHaveProperty("ok");
      expect(await read()).toMatchObject({ status: "assigned", technician_id: second });
      expect(await act(first, "depart")).toEqual({ error: "Bu əməliyyata icazəniz yoxdur." });

      // The history says who each assignment was for.
      const assigned = must(
        await w.admin
          .from("ticket_events")
          .select("technician_id")
          .eq("ticket_id", (await read()).id)
          .eq("event", "ticket.assigned")
          .order("created_at"),
      );
      expect(assigned).toEqual([{ technician_id: first.id }, { technician_id: second }]);
    });

    /** The messages waiting to be sent about a ticket. */
    const queued = async (ticketId: string) =>
      must(
        await world()
          .admin.from("outbox")
          .select("event, channel, status, attempts, payload")
          .eq("payload->>ticket_id", ticketId)
          .order("created_at"),
      );

    const message = (event: string, payload: Record<string, string>) => ({
      event,
      channel: "telegram",
      status: "pending",
      attempts: 0,
      payload,
    });

    test("creating a ticket queues one message; a refused creation queues none", async () => {
      const id = await open();
      const created = [message("ticket.created", { ticket_id: id })];
      expect(await queued(id)).toEqual(created);

      const create = (p_id: string, p_qr_token: string) =>
        world().admin.rpc("create_ticket", {
          p_id,
          p_qr_token,
          p_fault_type: "other",
          p_contact_phone: "+994501234567",
        });
      const second = randomUUID();
      expect((await create(second, token)).error?.code).toBe("23505");
      expect(await queued(second)).toEqual([]);
      const unknown = randomUUID();
      expect(must(await create(unknown, "0".repeat(32)))).toBeNull();
      expect(await queued(unknown)).toEqual([]);
      expect(await queued(id)).toEqual(created);
    });

    test("each assignment queues one message for its technician; a refused one none", async () => {
      const w = world();
      const id = await open();
      const admin = person("admin");
      const first = w.user.technician.id;
      const second = w.user.otherTechnician.id;
      const created = message("ticket.created", { ticket_id: id });
      const assigned = (technician_id: string) =>
        message("ticket.assigned", { ticket_id: id, technician_id });

      await act(admin, "accept");
      expect(await queued(id)).toEqual([created]);

      // Refused by the database function itself (not a technician), by the server (stale)
      // and by the function's own staleness check.
      expect(await act(admin, "assign", { technicianId: admin.id })).toHaveProperty("error");
      const stale = { status: "new" as const, technicianId: null };
      expect(
        await performTicketAction(admin, id, "assign", stale, { technicianId: first }),
      ).toEqual({ error: azTickets.errors.stale });
      const applied = await w.admin.rpc("change_ticket", {
        p_ticket_id: id,
        p_actor_id: admin.id,
        p_event: "ticket.assigned",
        p_expected_status: "new",
        p_new_status: "assigned",
        p_technician_id: first,
      });
      expect(must(applied)).toBe(false);
      expect(await queued(id)).toEqual([created]);

      expect(await act(admin, "assign", { technicianId: first })).toHaveProperty("ok");
      expect(await queued(id)).toEqual([created, assigned(first)]);

      expect(await act(admin, "assign", { technicianId: second })).toHaveProperty("ok");
      await act(admin, "note", { text: "called" });
      expect(await queued(id)).toEqual([created, assigned(first), assigned(second)]);
    });

    test("a note leaves the status alone", async () => {
      const id = await open();
      expect(await act(person("admin"), "note", { text: "called" })).toHaveProperty("ok");
      expect(await read()).toMatchObject({ status: "new" });
      expect(await history(id)).toContainEqual({
        event: "ticket.note",
        old_status: null,
        new_status: null,
        actor_id: world().user.admin.id,
        note: "called",
      });
    });

    test("a fridge with an open ticket cannot be archived, but can be moved", async () => {
      const w = world();
      await open();
      const update = (patch: object) =>
        w.user.admin.client.from("equipment").update(patch).eq("id", w.equipment.free);
      expect((await update({ deleted_at: new Date().toISOString() })).error?.code).toBe("23001");

      try {
        must(await update({ customer_id: w.customer.a }));
        expect(await read()).toMatchObject({ customer_id: w.customer.c });
      } finally {
        must(await update({ customer_id: w.customer.c }));
      }
    });

    test("take_rate_limit stops at the limit", async () => {
      const key = `rbac-suite:${randomBytes(6).toString("hex")}`;
      const take = async () =>
        must(
          await world().admin.rpc("take_rate_limit", {
            limit_key: key,
            max_hits: 2,
            window_seconds: 60,
          }),
        );
      try {
        expect([await take(), await take(), await take()]).toEqual([true, true, false]);
      } finally {
        must(await world().admin.from("rate_limits").delete().eq("key", key));
      }
    });

    test.each(["anon", ...SIGNED_IN] as const)(
      "the ticket functions are closed to %s",
      async (who) => {
        const w = world();
        const db = who === "anon" ? w.anon : w.user[who].client;
        expectDenied(await db.rpc("assignable_technicians"));
        expectDenied(
          await db.rpc("take_rate_limit", { limit_key: "x", max_hits: 1, window_seconds: 1 }),
        );
        expectDenied(
          await db.rpc("create_ticket", {
            p_id: randomUUID(),
            p_qr_token: token,
            p_fault_type: "other",
            p_contact_phone: "+994501234567",
          }),
        );
        expectDenied(
          await db.rpc("change_ticket", {
            p_ticket_id: w.ticket.unassigned,
            p_actor_id: randomUUID(),
            p_event: "ticket.status_changed",
            p_expected_status: "new",
            p_new_status: "accepted",
          }),
        );
        expectDenied(await db.from("rate_limits").select("id"));
      },
    );
  });
}
