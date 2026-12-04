import { describe, expect, test } from "vitest";
import { loginEmail, normalizePhone } from "@/lib/auth/identifier";

describe("normalizePhone", () => {
  test.each(["+994501234567", "994 50 123 45 67", "050-123-45-67", "(050) 123 45 67", "501234567"])(
    "%s",
    (input) => expect(normalizePhone(input)).toBe("+994501234567"),
  );

  test.each(["", "12345", "05012345678", "abc0501234567", "+1 202 555 0100"])("rejects %j", (input) =>
    expect(normalizePhone(input)).toBeNull(),
  );
});

describe("loginEmail", () => {
  test("lowercases e-mail addresses", () => {
    expect(loginEmail(" Admin@Example.com ")).toBe("admin@example.com");
  });

  test("maps a phone number to its internal address", () => {
    expect(loginEmail("050 123 45 67")).toBe("994501234567@phone.qrservis.local");
  });

  test("rejects the internal domain and nonsense", () => {
    expect(loginEmail("994501234567@phone.qrservis.local")).toBeNull();
    expect(loginEmail("hello")).toBeNull();
  });
});
