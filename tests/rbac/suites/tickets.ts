// One open ticket per fridge. Tickets are written by the server only, hence service_role.
import { afterEach, describe, expect, test } from "vitest";
import { must, type World } from "../fixtures";

const OPEN = [
  "new",
  "accepted",
  "assigned",
  "on_the_way",
  "in_repair",
  "waiting_parts",
  "awaiting_confirmation",
];

export function openTicketTests(world: () => World) {
  describe("one open ticket per equipment", () => {
    const open = (status = "new") =>
      world()
        .admin.from("tickets")
        .insert({
          equipment_id: world().equipment.free,
          customer_id: world().customer.c,
          fault_type: "other",
          contact_phone: "+994500000000",
          status,
        })
        .select("id")
        .single();
    const setStatus = (id: string, status: string) =>
      world().admin.from("tickets").update({ status }).eq("id", id);

    afterEach(async () => {
      must(await world().admin.from("tickets").delete().eq("equipment_id", world().equipment.free));
    });

    test.each(OPEN)("a second ticket is rejected while the first is %s", async (status) => {
      must(await open(status));
      expect((await open()).error?.code).toBe("23505");
    });

    test.each(["closed", "cancelled"])(
      "a new ticket is allowed once the first is %s",
      async (status) => {
        const first = must(await open()) as { id: string };
        expect((await open()).error?.code).toBe("23505");
        must(await setStatus(first.id, status));
        expect((await open()).error).toBeNull();
      },
    );

    test("an archived ticket does not block a new one", async () => {
      const first = must(await open()) as { id: string };
      must(
        await world()
          .admin.from("tickets")
          .update({ deleted_at: new Date().toISOString() })
          .eq("id", first.id),
      );
      expect((await open()).error).toBeNull();
    });

    test("a closed ticket cannot be reopened next to an open one", async () => {
      const first = must(await open("closed")) as { id: string };
      must(await open());
      expect((await setStatus(first.id, "in_repair")).error?.code).toBe("23505");
    });
  });
}
