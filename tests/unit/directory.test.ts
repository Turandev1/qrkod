import { beforeEach, describe, expect, test, vi } from "vitest";
import EditCustomerPage from "@/app/admin/customers/[id]/page";
import {
  archiveCustomer,
  createCustomer,
  restoreCustomer,
  updateCustomer,
} from "@/app/admin/customers/actions";
import { matches } from "@/app/admin/customers/matches";
import NewCustomerPage from "@/app/admin/customers/new/page";
import CustomersPage from "@/app/admin/customers/page";
import EditEquipmentPage from "@/app/admin/equipment/[id]/page";
import {
  archiveEquipment,
  createEquipment,
  restoreEquipment,
  updateEquipment,
} from "@/app/admin/equipment/actions";
import NewEquipmentPage from "@/app/admin/equipment/new/page";
import EquipmentPage from "@/app/admin/equipment/page";
import { az } from "@/lib/i18n/az";
import { azDirectory } from "@/lib/i18n/az-directory";
import { PERMISSIONS, type Permission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

type Call = [method: string, ...args: unknown[]];
interface Query {
  table: string;
  calls: Call[];
}

const ID = "c0000000-0000-4000-8000-000000000001";
const OWNER = "d0000000-0000-4000-8000-000000000001";

/** Table queries are recorded and answered, in order, with the given responses. */
function use(permissions: readonly Permission[], ...responses: unknown[]) {
  const queries: Query[] = [];
  const query = (table: string) => {
    // Reading the signed-in user's profile is not one of the recorded queries.
    if (table === "profiles") {
      const data = { full_name: "Test", phone: null, is_active: true, deleted_at: null };
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data }) }) }) };
    }
    const record: Query = { table, calls: [] };
    queries.push(record);
    const response = { data: responses[queries.length - 1] ?? null, error: null };
    const builder: object = new Proxy(
      {},
      {
        get: (_, method: string) =>
          method === "then"
            ? (resolve: (value: unknown) => void) => resolve(response)
            : (...args: unknown[]) => {
                record.calls.push([method, ...args]);
                return builder;
              },
      },
    );
    return builder;
  };
  vi.mocked(createClient).mockResolvedValue({
    auth: { getUser: async () => ({ data: { user: { id: "user-1" } }, error: null }) },
    rpc: async () => ({ data: permissions, error: null }),
    from: query,
  } as never);
  return queries;
}

const written = (queries: Query[]) =>
  queries.flatMap((q) =>
    q.calls
      .filter(([method]) => ["insert", "update", "upsert", "delete"].includes(method))
      .map(([method, values]) => ({ table: q.table, method, values })),
  );

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

const STORE = { name: "Market", address: "Bakı" };
const FRIDGE = { customer_id: ID };
const NOT_FOUND = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };
const redirectTo = (path: string) => ({ digest: expect.stringContaining(`;${path};`) });
const without = (permission: Permission) => PERMISSIONS.filter((p) => p !== permission);

beforeEach(() => {
  vi.mocked(createClient).mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const params = Promise.resolve({ id: ID });
const searchParams = Promise.resolve({});

const GUARDED: [string, Permission, () => Promise<unknown>][] = [
  ["customers list", "customers.view", () => CustomersPage({ searchParams })],
  ["new store page", "customers.create", () => NewCustomerPage()],
  ["edit store page", "customers.edit", () => EditCustomerPage({ params })],
  ["createCustomer", "customers.create", () => createCustomer({}, form(STORE))],
  ["updateCustomer", "customers.edit", () => updateCustomer(ID, {}, form(STORE))],
  ["archiveCustomer", "customers.delete", () => archiveCustomer(ID)],
  ["restoreCustomer", "customers.delete", () => restoreCustomer(ID)],
  ["fridge list", "equipment.view", () => EquipmentPage({ searchParams })],
  ["new fridge page", "equipment.create", () => NewEquipmentPage({ searchParams })],
  ["edit fridge page", "equipment.edit", () => EditEquipmentPage({ params })],
  ["createEquipment", "equipment.create", () => createEquipment({}, form(FRIDGE))],
  ["updateEquipment", "equipment.edit", () => updateEquipment(ID, {}, form(FRIDGE))],
  ["archiveEquipment", "equipment.delete", () => archiveEquipment(ID)],
  ["restoreEquipment", "equipment.delete", () => restoreEquipment(ID)],
];

test.each(GUARDED)("%s is a 404 without %s and touches no table", async (_, permission, run) => {
  const queries = use(without(permission));
  await expect(run()).rejects.toMatchObject(NOT_FOUND);
  expect(queries).toEqual([]);
});

test.each([
  ["updateCustomer", () => updateCustomer("x", {}, form(STORE))],
  ["archiveCustomer", () => archiveCustomer("x")],
  ["restoreCustomer", () => restoreCustomer("x")],
  ["updateEquipment", () => updateEquipment("x", {}, form(FRIDGE))],
  ["archiveEquipment", () => archiveEquipment("x")],
  ["restoreEquipment", () => restoreEquipment("x")],
])("%s refuses an id that is not a uuid", async (_, run) => {
  const queries = use(PERMISSIONS);
  await expect(run()).resolves.toEqual({ error: az.common.failed });
  expect(queries).toEqual([]);
});

describe("store input", () => {
  const text = azDirectory.customers;

  test.each([
    [{ name: "  " }, text.nameRequired],
    [{ address: "" }, text.addressRequired],
    [{ phone: "12345" }, az.common.invalidPhone],
    [{ lat: "40.4" }, text.coordinatesBoth],
    [{ lng: "49.8" }, text.coordinatesBoth],
    [{ lat: "90.1", lng: "49" }, text.coordinatesInvalid],
    [{ lat: "40", lng: "-180.5" }, text.coordinatesInvalid],
    [{ lat: "north", lng: "49" }, text.coordinatesInvalid],
    [{ lat: "40", lng: "1e1" }, text.coordinatesInvalid],
  ])("rejects %o", async (fields, error) => {
    const queries = use(PERMISSIONS);
    await expect(createCustomer({}, form({ ...STORE, ...fields }))).resolves.toEqual({ error });
    await expect(updateCustomer(ID, {}, form({ ...STORE, ...fields }))).resolves.toEqual({ error });
    expect(queries).toEqual([]);
  });

  test("is normalised, and only the editable columns are written", async () => {
    const queries = use(PERMISSIONS);
    const data = form({
      name: " Market ",
      address: "Bakı",
      phone: "012 555 00 01",
      lat: "40,4093",
      lng: "49.8671",
      id: "forged",
      deleted_at: "2026-01-01",
    });
    await expect(createCustomer({}, data)).rejects.toMatchObject(redirectTo("/admin/customers"));
    expect(written(queries)).toEqual([
      {
        table: "customers",
        method: "insert",
        values: { ...STORE, phone: "+994125550001", lat: 40.4093, lng: 49.8671 },
      },
    ]);
  });

  test("keeps the optional fields empty", async () => {
    const queries = use(PERMISSIONS, [{ id: ID }]);
    await expect(updateCustomer(ID, {}, form(STORE))).resolves.toEqual({ ok: az.common.saved });
    expect(written(queries)[0].values).toEqual({ ...STORE, phone: null, lat: null, lng: null });
  });
});

test.each([
  ["updateCustomer", [[]], () => updateCustomer(ID, {}, form(STORE))],
  ["archiveCustomer", [[], []], () => archiveCustomer(ID)],
  ["restoreCustomer", [[]], () => restoreCustomer(ID)],
  ["updateEquipment", [{ id: ID }, []], () => updateEquipment(ID, {}, form(FRIDGE))],
  ["archiveEquipment", [[]], () => archiveEquipment(ID)],
  ["restoreEquipment", [{ customers: { deleted_at: null } }, []], () => restoreEquipment(ID)],
])("%s reports a failure when no row was changed", async (_, responses, run) => {
  use(PERMISSIONS, ...responses);
  await expect(run()).resolves.toEqual({ error: az.common.failed });
});

describe("archive rules", () => {
  test("a store with fridges that are not archived stays", async () => {
    const queries = use(PERMISSIONS, [{ id: "fridge" }]);
    await expect(archiveCustomer(ID)).resolves.toEqual({
      error: azDirectory.customers.hasFridges,
    });
    expect(queries[0].calls).toContainEqual(["is", "deleted_at", null]);
    expect(written(queries)).toEqual([]);
  });

  test("a store without them is archived", async () => {
    const queries = use(PERMISSIONS, [], [{ id: ID }]);
    await expect(archiveCustomer(ID)).resolves.toEqual({});
    expect(written(queries)).toEqual([
      { table: "customers", method: "update", values: { deleted_at: expect.any(String) } },
    ]);
  });

  test("a store is not archived by someone who cannot see its fridges", async () => {
    const queries = use(without("equipment.view"));
    await expect(archiveCustomer(ID)).resolves.toEqual({ error: az.common.denied });
    expect(queries).toEqual([]);
  });

  test.each([
    [{ deleted_at: "2026-01-01T00:00:00Z" }, azDirectory.equipment.storeArchived],
    [null, az.common.denied],
  ])("a fridge is not restored when its store reads as %o", async (customers, error) => {
    const queries = use(PERMISSIONS, { customers });
    await expect(restoreEquipment(ID)).resolves.toEqual({ error });
    expect(written(queries)).toEqual([]);
  });

  test("a fridge of a current store is restored", async () => {
    const queries = use(PERMISSIONS, { customers: { deleted_at: null } }, [{ id: ID }]);
    await expect(restoreEquipment(ID)).resolves.toEqual({});
    expect(written(queries)[0].values).toEqual({ deleted_at: null });
  });
});

describe("fridge input", () => {
  const error = azDirectory.equipment.storeRequired;
  const forged = { code: "AZ-999999", qr_token: "chosen", owner_company_id: "forged" };

  test.each(["", "not-a-uuid"])("needs a store (%o)", async (customer_id) => {
    const queries = use(PERMISSIONS);
    await expect(createEquipment({}, form({ customer_id }))).resolves.toEqual({ error });
    await expect(updateEquipment(ID, {}, form({ customer_id }))).resolves.toEqual({ error });
    expect(queries).toEqual([]);
  });

  test("is not put into an archived or unknown store", async () => {
    // The store query filters on deleted_at, so an archived store is simply not returned.
    const created = use(PERMISSIONS, null);
    await expect(createEquipment({}, form(FRIDGE))).resolves.toEqual({ error });
    expect(created[0].calls).toContainEqual(["is", "deleted_at", null]);
    expect(written(created)).toEqual([]);

    const moved = use(PERMISSIONS, null);
    await expect(updateEquipment(ID, {}, form(FRIDGE))).resolves.toEqual({ error });
    expect(written(moved)).toEqual([]);
  });

  test("is added with the owner company; code and qr_token are left to the database", async () => {
    const queries = use(PERMISSIONS, { id: ID }, { id: OWNER });
    const data = form({ ...FRIDGE, ...forged, model: " FV 400 ", serial_number: "" });
    await expect(createEquipment({}, data)).rejects.toMatchObject(
      redirectTo(`/admin/equipment?customer=${ID}`),
    );
    expect(written(queries)).toEqual([
      {
        table: "equipment",
        method: "insert",
        values: { ...FRIDGE, model: "FV 400", serial_number: null, owner_company_id: OWNER },
      },
    ]);
  });

  test("an edit changes only the store, model and serial number", async () => {
    const queries = use(PERMISSIONS, { id: ID }, [{ id: ID }]);
    await expect(updateEquipment(ID, {}, form({ ...FRIDGE, ...forged }))).resolves.toEqual({
      ok: az.common.saved,
    });
    expect(written(queries)[0].values).toEqual({ ...FRIDGE, model: null, serial_number: null });
  });
});

test.each([
  ["", "Anything", true],
  ["nərim", "Nərimanov Market", true],
  ["klimasan", "KLIMASAN D 372", true],
  ["İşıq", "işıq", true],
  ["yasamal", "Nərimanov Market", false],
])("search %o in %o", (query, value, expected) => {
  expect(matches(query, null, value)).toBe(expected);
});
