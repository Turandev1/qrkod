// The public form's server action: anyone can call it, with anything.
import { createHash } from "node:crypto";
import { after } from "next/server";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { submitRequest } from "@/app/s/[token]/actions";
import { sendPendingSafely } from "@/lib/notifications/send";
import { createAdminClient } from "@/lib/supabase/admin";
import { createTicket } from "@/lib/tickets/create";

const requestHeaders = vi.hoisted(() => new Map<string, string>());

vi.mock("next/headers", () => ({ headers: async () => requestHeaders }));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/lib/notifications/send", () => ({ sendPendingSafely: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));
vi.mock("@/lib/tickets/create", () => ({ createTicket: vi.fn() }));

const TOKEN = "0123456789abcdef0123456789abcdef";
const valid = {
  qrToken: TOKEN,
  faultType: "door",
  description: "",
  contactPhone: "050 123 45 67",
  files: [{ type: "image/jpeg", size: 1000 }],
};
const created = { ok: true as const, number: 42, uploads: [{ index: 0, path: "p", token: "t" }] };
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

const rpc = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  requestHeaders.clear();
  requestHeaders.set("x-forwarded-for", "203.0.113.7, 10.0.0.1");
  rpc.mockResolvedValue({ data: true, error: null });
  vi.mocked(createAdminClient).mockReturnValue({ rpc } as never);
  vi.mocked(createTicket).mockResolvedValue(created);
});

describe("invalid input", () => {
  test.each([
    ["failed", null],
    ["failed", "text"],
    ["not_found", { ...valid, qrToken: "abc" }],
    ["not_found", { ...valid, qrToken: [TOKEN] }],
    ["fault_type", { ...valid, faultType: "broken" }],
    ["fault_type", { ...valid, faultType: undefined }],
    ["phone", { ...valid, contactPhone: "123" }],
    ["phone", { ...valid, contactPhone: 501234567 }],
    ["description", { ...valid, description: "a".repeat(2001) }],
    ["description", { ...valid, description: { trim: "no" } }],
    ["files", { ...valid, files: "none" }],
    ["files", { ...valid, files: [null] }],
    ["files", { ...valid, files: [{ type: "application/pdf", size: 10 }] }],
    ["files", { ...valid, files: [{ type: "video/mp4", size: 51 * 1024 * 1024 }] }],
    ["files", { ...valid, files: [{ type: "image/jpeg", size: "10" }] }],
    ["files", { ...valid, files: Array(6).fill(valid.files[0]) }],
  ])("%s: no hit is spent and no ticket is made", async (error, input) => {
    expect(await submitRequest(input)).toEqual({ ok: false, error });
    expect(rpc).not.toHaveBeenCalled();
    expect(createTicket).not.toHaveBeenCalled();
  });
});

describe("rate limit", () => {
  const hit = (key: string, max: number) => [
    "take_rate_limit",
    { limit_key: key, max_hits: max, window_seconds: 3600 },
  ];

  test("counts the first forwarded address, hashed, and the fridge", async () => {
    await submitRequest(valid);
    expect(rpc.mock.calls).toEqual([
      hit(`request:ip:${hash("203.0.113.7")}`, 20),
      hit(`request:qr:${TOKEN}`, 5),
    ]);
  });

  test("a blocked address does not use up the fridge's attempts", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    expect(await submitRequest(valid)).toEqual({ ok: false, error: "rate_limit" });
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(createTicket).not.toHaveBeenCalled();
  });

  test("the fridge limit stops the request too", async () => {
    rpc.mockResolvedValueOnce({ data: true, error: null });
    rpc.mockResolvedValueOnce({ data: false, error: null });
    expect(await submitRequest(valid)).toEqual({ ok: false, error: "rate_limit" });
    expect(createTicket).not.toHaveBeenCalled();
  });

  test("when it cannot be checked, nothing is created", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "db down" } });
    expect(await submitRequest(valid)).toEqual({ ok: false, error: "failed" });
    expect(createTicket).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalled();
  });
});

describe("creating", () => {
  test("passes on only the expected fields", async () => {
    const result = await submitRequest({
      ...valid,
      source: "forged",
      externalRef: "forged",
      files: [{ type: "image/jpeg", size: 1000, path: "forged" }],
    });
    expect(result).toEqual(created);
    expect(vi.mocked(createTicket).mock.calls).toEqual([[valid]]);
  });

  test("the message is sent after the response", async () => {
    await submitRequest(valid);
    expect(after).toHaveBeenCalledExactlyOnceWith(sendPendingSafely);
    expect(sendPendingSafely).not.toHaveBeenCalled();
  });

  test("returns the refusal of createTicket", async () => {
    vi.mocked(createTicket).mockResolvedValue({ ok: false, error: "already_open" });
    expect(await submitRequest(valid)).toEqual({ ok: false, error: "already_open" });
    expect(after).not.toHaveBeenCalled();
  });

  test("an unexpected error is logged and not shown", async () => {
    vi.mocked(createTicket).mockRejectedValue(new Error("secret detail"));
    expect(await submitRequest(valid)).toEqual({ ok: false, error: "failed" });
    expect(console.error).toHaveBeenCalled();
  });
});
