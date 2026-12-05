// The admin QR page: codes appear only after a store (or a fridge) is chosen.
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, test, vi } from "vitest";
import QrPage from "@/app/admin/qr/page";
import { azQr } from "@/lib/i18n/az-qr";
import { selectAll } from "@/lib/supabase/select-all";

vi.mock("@/lib/auth/session", () => ({ requirePermission: vi.fn() }));
vi.mock("@/lib/env", () => ({ appUrl: () => "https://servis.example.az" }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/select-all", () => ({ selectAll: vi.fn() }));

const fridge = (id: string, code: string, customer: string) => ({
  id,
  code,
  qr_token: id.repeat(16),
  model: null,
  customer_id: customer,
  customers: { name: `Mağaza ${customer}` },
});

const render = async (params: { customer?: string; equipment?: string } = {}) =>
  renderToStaticMarkup(await QrPage({ searchParams: Promise.resolve(params) }));

describe("QR page", () => {
  beforeEach(() => {
    vi.mocked(selectAll).mockResolvedValue([
      fridge("e1", "AZ-000001", "c1"),
      fridge("e2", "AZ-000002", "c2"),
    ]);
  });

  test("offers the stores and generates nothing by itself", async () => {
    const html = await render();
    expect(html).toContain(azQr.generate);
    expect(html).toContain("Mağaza c1");
    expect(html).not.toContain("AZ-000001");
    expect(html).not.toContain(azQr.share);
  });

  test("a chosen store gets its own codes with copy and share buttons", async () => {
    const html = await render({ customer: "c1" });
    for (const shown of ["AZ-000001", azQr.copyImage, azQr.copyLink, azQr.share]) {
      expect(html).toContain(shown);
    }
    expect(html).not.toContain("AZ-000002");
  });

  test("a direct link to a fridge still works", async () => {
    const html = await render({ equipment: "e2" });
    expect(html).toContain("AZ-000002");
    expect(html).not.toContain("AZ-000001");
  });
});
