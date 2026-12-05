import QRCode from "qrcode";
import { describe, expect, test } from "vitest";
import { pickFridges } from "@/lib/qr/select";
import { qrPng, qrSvg } from "@/lib/qr/svg";
import { parseQrBase, stickerUrl } from "@/lib/qr/url";

const token = "0123456789abcdef0123456789abcdef";

describe("parseQrBase", () => {
  test.each([
    ["https://servis.example.az", "https://servis.example.az"],
    ["https://servis.example.az/", "https://servis.example.az"],
    ["https://servis.example.az///", "https://servis.example.az"],
    [" https://Servis.Example.az:8443 ", "https://servis.example.az:8443"],
  ])("accepts %j for real stickers", (value, base) => {
    expect(parseQrBase(value)).toEqual({ base, testOnly: false });
  });

  test.each([
    "http://servis.example.az",
    "http://192.168.1.10:3000",
    "http://localhost:3000",
    "https://localhost",
    "https://app.localhost",
    "https://127.0.0.1:3000",
    "https://[::1]:3000",
    "https://0.0.0.0",
  ])("marks %s as test only", (value) => {
    expect(parseQrBase(value)?.testOnly).toBe(true);
  });

  test.each([
    undefined,
    "",
    "servis.example.az",
    "localhost:3000",
    "/relative",
    "ftp://example.az",
    "javascript:alert(1)",
    "https://",
    "https://example.az/qr/",
    "https://example.az/admin",
    "https://example.az?a=1",
    "https://example.az#x",
    "https://user:pass@example.az",
  ])("rejects %j", (value) => {
    expect(parseQrBase(value)).toBeNull();
  });

  test("builds the address of the public page", () => {
    const { base } = parseQrBase("https://servis.example.az/")!;
    expect(stickerUrl(base, token)).toBe(`https://servis.example.az/s/${token}`);
  });
});

describe("qrSvg", () => {
  const url = `https://servis.example.az/s/${token}`;

  test("is black on white, level H, with a 4-module quiet zone", async () => {
    const svg = await qrSvg(url);
    const side = QRCode.create(url, { errorCorrectionLevel: "H" }).modules.size + 8;

    expect(svg).toMatch(/^<svg /);
    expect(svg).toContain(`viewBox="0 0 ${side} ${side}"`);
    expect(svg).toContain(`<path fill="#ffffff" d="M0 0h${side}v${side}H0z"/>`);
    expect(svg).toContain('stroke="#000000"');
    // First dark module: the finder pattern starts right after the quiet zone.
    expect(svg).toContain('d="M4 4.5h7');
  });

  test("differs for different addresses", async () => {
    expect(await qrSvg(url)).not.toBe(await qrSvg(`${url.slice(0, -1)}0`));
  });
});

describe("qrPng", () => {
  test("is a PNG data URL", async () => {
    expect(await qrPng(`https://servis.example.az/s/${token}`)).toMatch(/^data:image\/png;base64,/);
  });
});

describe("pickFridges", () => {
  const rows = [
    { id: "e1", customer_id: "c1" },
    { id: "e2", customer_id: "c1" },
    { id: "e3", customer_id: "c2" },
  ];
  const ids = (...args: [string | string[] | undefined, string | string[] | undefined]) =>
    pickFridges(rows, ...args).map((row) => row.id);

  test("shows everything without parameters, also for the 'all stores' option", () => {
    expect(ids(undefined, undefined)).toEqual(["e1", "e2", "e3"]);
    expect(ids("", undefined)).toEqual(["e1", "e2", "e3"]);
  });

  test("narrows to a store, one fridge or several", () => {
    expect(ids("c1", undefined)).toEqual(["e1", "e2"]);
    expect(ids(undefined, "e3")).toEqual(["e3"]);
    expect(ids(undefined, ["e1", "e3"])).toEqual(["e1", "e3"]);
    expect(ids("c1", ["e2", "e3"])).toEqual(["e2"]);
  });

  test("an unknown or malformed id matches nothing", () => {
    expect(ids("nonsense", undefined)).toEqual([]);
    expect(ids(undefined, "' or 1=1")).toEqual([]);
  });
});
