import { describe, expect, test } from "vitest";
import { azWhatsapp } from "@/lib/i18n/az/whatsapp";
import { whatsappUrl, storeMessage } from "@/lib/notifications/whatsapp";
import { TICKET_STATUSES, type TicketStatus } from "@/lib/tickets/status";

describe("whatsappUrl", () => {
  test("keeps only the digits of the phone", () => {
    expect(whatsappUrl("+994501234567")).toBe("https://wa.me/994501234567");
    expect(whatsappUrl("+994 (50) 123-45-67")).toBe("https://wa.me/994501234567");
  });

  test("encodes the text", () => {
    const text = "Salam! №5 & AZ-000001?\nİş bitdi #1";
    const url = new URL(whatsappUrl("+994501234567", text));
    expect(url.pathname).toBe("/994501234567");
    expect([...url.searchParams]).toEqual([["text", text]]);
    expect(url.hash).toBe("");
  });

  test("leaves an empty text out", () => {
    expect(whatsappUrl("+994501234567", "")).toBe("https://wa.me/994501234567");
  });
});

// docs/MVP.md section 7: the store hears about acceptance, the technician on the way and
// the finished work.
describe("storeMessage", () => {
  const messages: Record<TicketStatus, keyof typeof azWhatsapp | null> = {
    new: null,
    accepted: "accepted",
    assigned: "assigned",
    on_the_way: "onTheWay",
    in_repair: null,
    waiting_parts: null,
    awaiting_confirmation: "done",
    closed: "done",
    cancelled: null,
  };

  test.each(TICKET_STATUSES)("%s", (status) => {
    const message = storeMessage({ status, number: 1005, code: "AZ-000002" });
    const expected = messages[status];
    if (!expected) {
      expect(message).toBeNull();
      return;
    }
    expect(message).toBe(azWhatsapp[expected](1005, "AZ-000002"));
    expect(message).toContain("1005");
    expect(message).toContain("AZ-000002");
  });
});
