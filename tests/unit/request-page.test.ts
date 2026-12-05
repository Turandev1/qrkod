// The page behind the QR code: what it reads, and when it offers the form.
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, test, vi } from "vitest";
import PublicEquipmentPage from "@/app/s/[token]/page";
import { azRequest } from "@/lib/i18n/az-request";
import { azTickets } from "@/lib/i18n/az-tickets";
import { createAdminClient } from "@/lib/supabase/admin";

vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));

const TOKEN = "0123456789abcdef0123456789abcdef";
const fridge = { code: "AZ-000001", model: "M1", customers: { name: "Mağaza 1" } };
const selects: string[] = [];

function database({ equipment = fridge as typeof fridge | null, openTickets = 0 } = {}) {
  vi.mocked(createAdminClient).mockReturnValue({
    from: (table: string) => {
      const answer =
        table === "equipment" ? { data: equipment, error: null } : { count: openTickets, error: null };
      const query = {
        select: (columns: string) => {
          selects.push(`${table}: ${columns}`);
          return query;
        },
        eq: () => query,
        in: () => query,
        is: () => query,
        maybeSingle: async () => answer,
        then: (resolve: (value: typeof answer) => void) => resolve(answer),
      };
      return query;
    },
  } as never);
}

const render = async (token = TOKEN) =>
  renderToStaticMarkup(await PublicEquipmentPage({ params: Promise.resolve({ token }) }));

describe("public request page", () => {
  beforeEach(() => {
    selects.length = 0;
  });

  test("shows the fridge and the form with the six fault types", async () => {
    database();
    const html = await render();
    for (const shown of ["AZ-000001", "M1", "Mağaza 1", ...Object.values(azTickets.faults)]) {
      expect(html).toContain(shown);
    }
    expect(selects).toEqual([
      "equipment: code, model, customers!inner(name)",
      "tickets: equipment!inner(qr_token)",
    ]);
  });

  test("with an open ticket there is a notice and no form", async () => {
    database({ openTickets: 1 });
    const html = await render();
    expect(html).toContain(azRequest.errors.already_open);
    expect(html).not.toContain("<form");
  });

  test("a bad token or an unknown fridge is 404", async () => {
    const notFound = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };
    database({ equipment: null });
    await expect(render()).rejects.toMatchObject(notFound);
    await expect(render("nope")).rejects.toMatchObject(notFound);
  });
});
