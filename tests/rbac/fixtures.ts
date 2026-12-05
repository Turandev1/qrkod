// Everything the suite creates is marked, so that cleanup() also removes the leftovers of an
// aborted run and never touches seeded or other people's rows.
import { randomBytes, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect } from "vitest";
import { ROLE_KEYS, ROLE_PERMISSIONS, type Permission, type RoleKey } from "@/lib/rbac/permissions";
import { loadEnv } from "./env";

/** Prefix of names, paths and outbox events. */
export const MARK = "rbac-suite";
export const EMAIL_DOMAIN = "rbac-suite.test";
export const TEST_ROLE = "rbac_suite_role";
export const TEST_PERMISSION = "rbac_suite.target";
/** Panel users who are neither admins nor technicians. Exists only while the suite runs. */
export const STAFF_ROLE = "rbac_suite_staff";
const STAFF_PERMISSIONS: readonly Permission[] = [
  "tickets.view",
  "tickets.accept",
  "tickets.assign",
  "tickets.cancel",
  "tickets.close",
  "tickets.note",
  "customers.view",
  "equipment.view",
];

/** The kinds of signed-in user: the seeded roles and "staff" (STAFF_ROLE). */
export const SIGNED_IN = ["super_admin", "admin", "staff", "technician"] as const;
export type SignedIn = (typeof SIGNED_IN)[number];
export const PERMISSIONS_OF: Record<SignedIn, readonly Permission[]> = {
  ...ROLE_PERMISSIONS,
  staff: STAFF_PERMISSIONS,
};

/** One signed-in user per SIGNED_IN, a second technician and an Auth user without a profile. */
const PERSONAS = {
  super_admin: "super_admin",
  admin: "admin",
  staff: "staff",
  technician: "technician",
  otherTechnician: "technician",
  orphan: null,
} as const satisfies Record<string, SignedIn | null>;
export type Persona = keyof typeof PERSONAS;
export const PERSONA_NAMES = Object.keys(PERSONAS) as Persona[];

/** A user_permissions row per role that changes nothing (the role lacks the permission). */
export const NOOP_OVERRIDE: Record<SignedIn, string> = {
  super_admin: "tickets.work",
  admin: "tickets.work",
  staff: "tickets.work",
  technician: "reports.view",
};

export interface World {
  /** service_role: fixtures, positive controls and checking what really happened. */
  admin: SupabaseClient;
  anon: SupabaseClient;
  user: Record<Persona, { id: string; client: SupabaseClient }>;
  roleId: Record<SignedIn | "test", string>;
  company: string;
  customer: { a: string; b: string; c: string };
  /** "free" has no ticket. */
  equipment: { a: string; b: string; c: string; free: string };
  /** a: technician, b: otherTechnician. */
  ticket: { a: string; b: string; unassigned: string };
}

/** The data of a supabase-js response; throws instead of letting an error pass silently. */
export function must<R extends { data: unknown; error: { message: string } | null }>(
  result: R,
): R["data"] {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

/** Refused by a missing grant, an RLS check or guard_archive (SQLSTATE insufficient_privilege). */
export function expectDenied(result: { error: { code?: string; message: string } | null }) {
  expect(result.error?.code, result.error?.message ?? "the request was accepted").toBe("42501");
}

/** Sorted distinct values of one column of a successful select. */
export function column(
  result: { data: unknown; error: { message: string } | null },
  name: string,
): string[] {
  const rows = must(result) as Record<string, string>[];
  return [...new Set(rows.map((row) => row[name]))].sort();
}

function client(key: "publishableKey" | "serviceRoleKey") {
  const env = loadEnv();
  return createClient(env.url, env[key], {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** The outbox rows the ticket functions wrote. Their events are not marked. */
export async function removeOutbox(admin: SupabaseClient, ticketIds: string[]) {
  if (!ticketIds.length) return;
  must(await admin.from("outbox").delete().in("payload->>ticket_id", ticketIds));
}

export async function cleanup(admin: SupabaseClient) {
  const userIds: string[] = [];
  for (let page = 1; ; page++) {
    const { users } = must(await admin.auth.admin.listUsers({ page, perPage: 200 }));
    userIds.push(...users.filter((u) => u.email?.endsWith(`@${EMAIL_DOMAIN}`)).map((u) => u.id));
    if (users.length < 200) break;
  }

  const ids = async (table: string, filterColumn: string, values: string[]) =>
    values.length
      ? column(await admin.from(table).select("id").in(filterColumn, values), "id")
      : [];
  const marked = async (table: string) =>
    column(await admin.from(table).select("id").like("name", `${MARK}%`), "id");
  const remove = async (table: string, filterColumn: string, values: string[]) => {
    if (values.length) must(await admin.from(table).delete().in(filterColumn, values));
  };

  const companies = await marked("owner_companies");
  const customers = await marked("customers");
  const equipment = [
    ...(await ids("equipment", "customer_id", customers)),
    ...(await ids("equipment", "owner_company_id", companies)),
  ];
  const tickets = await ids("tickets", "equipment_id", equipment);

  await remove("attachments", "ticket_id", tickets);
  await remove("ticket_events", "ticket_id", tickets);
  must(await admin.from("outbox").delete().like("event", `${MARK}%`));
  await removeOutbox(admin, tickets);
  await remove("tickets", "id", tickets);
  await remove("equipment", "id", equipment);
  await remove("customers", "id", customers);
  await remove("owner_companies", "id", companies);
  // Profiles, user_permissions and telegram_links go with the Auth user.
  for (const id of userIds) must(await admin.auth.admin.deleteUser(id));
  must(await admin.from("roles").delete().like("key", "rbac\\_suite%"));
  must(await admin.from("permissions").delete().like("key", "rbac\\_suite%"));
}

export async function createWorld(): Promise<World> {
  const admin = client("serviceRoleKey");
  // Leftovers of an aborted run.
  await cleanup(admin);
  try {
    return await build(admin);
  } catch (error) {
    await cleanup(admin);
    throw error;
  }
}

async function build(admin: SupabaseClient): Promise<World> {
  const insert = async (table: string, rows: object | object[]) => {
    must(await admin.from(table).insert(rows));
  };

  await insert("roles", [
    { key: TEST_ROLE, name: `${MARK}: role` },
    { key: STAFF_ROLE, name: `${MARK}: staff` },
  ]);
  await insert("permissions", { key: TEST_PERMISSION });
  const roles = must(await admin.from("roles").select("id, key")) as { id: string; key: string }[];
  const idOfRole = (key: string) => {
    const role = roles.find((r) => r.key === key);
    if (!role) throw new Error(`Role not found: ${key}`);
    return role.id;
  };
  const roleId = {
    ...(Object.fromEntries(ROLE_KEYS.map((k) => [k, idOfRole(k)])) as Record<RoleKey, string>),
    staff: idOfRole(STAFF_ROLE),
    test: idOfRole(TEST_ROLE),
  };
  await insert("role_permissions", [
    { role_id: roleId.test, permission_key: TEST_PERMISSION },
    ...STAFF_PERMISSIONS.map((permission_key) => ({ role_id: roleId.staff, permission_key })),
  ]);

  // Password sign-ins are rate limited: each user signs in exactly once per run.
  const user = {} as World["user"];
  for (const [persona, role] of Object.entries(PERSONAS) as [Persona, SignedIn | null][]) {
    const email = `${persona.toLowerCase()}-${randomBytes(4).toString("hex")}@${EMAIL_DOMAIN}`;
    const password = randomBytes(24).toString("base64url");
    const created = must(
      await admin.auth.admin.createUser({ email, password, email_confirm: true }),
    );
    const id = created.user!.id;
    if (role) {
      await insert("profiles", { id, full_name: `${MARK}: ${persona}`, role_id: roleId[role] });
    }
    const session = client("publishableKey");
    const { error } = await session.auth.signInWithPassword({ email, password });
    if (error) {
      const hint = error.status === 429 ? " (Auth rate limit: wait 5 minutes)" : "";
      throw new Error(`Sign-in failed for ${persona}: ${error.message}${hint}`);
    }
    user[persona] = { id, client: session };
  }

  await insert(
    "user_permissions",
    SIGNED_IN.map((role) => ({
      user_id: user[role].id,
      permission_key: NOOP_OVERRIDE[role],
      granted: false,
    })),
  );

  const company = randomUUID();
  const customer = { a: randomUUID(), b: randomUUID(), c: randomUUID() };
  const equipment = { a: randomUUID(), b: randomUUID(), c: randomUUID(), free: randomUUID() };
  const ticket = { a: randomUUID(), b: randomUUID(), unassigned: randomUUID() };

  await insert("owner_companies", { id: company, name: `${MARK}: company` });
  await insert(
    "customers",
    Object.entries(customer).map(([key, id]) => ({
      id,
      name: `${MARK}: customer ${key}`,
      address: "address",
    })),
  );
  const equipmentRow = (key: keyof typeof equipment, customerKey: keyof typeof customer) => ({
    id: equipment[key],
    // An explicit code leaves the AZ- sequence alone.
    code: `RBAC-${randomBytes(6).toString("hex")}`,
    model: "model",
    customer_id: customer[customerKey],
    owner_company_id: company,
  });
  await insert("equipment", [
    equipmentRow("a", "a"),
    equipmentRow("b", "b"),
    equipmentRow("c", "c"),
    equipmentRow("free", "c"),
  ]);
  const ticketRow = (key: "a" | "b" | "c", id: string, status: string, technician?: string) => ({
    id,
    equipment_id: equipment[key],
    customer_id: customer[key],
    fault_type: "other",
    contact_phone: "+994500000000",
    status,
    technician_id: technician ?? null,
  });
  await insert("tickets", [
    ticketRow("a", ticket.a, "assigned", user.technician.id),
    ticketRow("b", ticket.b, "in_repair", user.otherTechnician.id),
    ticketRow("c", ticket.unassigned, "new"),
  ]);
  await insert(
    "ticket_events",
    Object.values(ticket).map((ticket_id) => ({ ticket_id, event: `${MARK}.created` })),
  );
  await insert(
    "attachments",
    Object.values(ticket).map((ticket_id) => ({
      ticket_id,
      path: `${MARK}/${ticket_id}.jpg`,
      kind: "photo",
    })),
  );
  // "sent", so that no sender ever picks it up.
  await insert("outbox", {
    event: `${MARK}.fixture`,
    channel: "telegram",
    payload: {},
    status: "sent",
  });
  await insert("telegram_links", {
    user_id: user.technician.id,
    code: `${MARK}-${randomBytes(12).toString("hex")}`,
    expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  });

  return {
    admin,
    anon: client("publishableKey"),
    user,
    roleId,
    company,
    customer,
    equipment,
    ticket,
  };
}

/** Runs fn with user_permissions rows for a fixture user, then removes them. */
export async function withOverrides(
  world: World,
  persona: Persona,
  overrides: Record<string, boolean>,
  fn: () => Promise<void>,
) {
  const user_id = world.user[persona].id;
  const keys = Object.keys(overrides);
  const clear = async () =>
    must(
      await world.admin
        .from("user_permissions")
        .delete()
        .eq("user_id", user_id)
        .in("permission_key", keys),
    );
  const noop = NOOP_OVERRIDE[persona as SignedIn];
  await clear();
  try {
    must(
      await world.admin
        .from("user_permissions")
        .insert(keys.map((k) => ({ user_id, permission_key: k, granted: overrides[k] }))),
    );
    await fn();
  } finally {
    await clear();
    // Put the fixture's no-op row back if this call replaced it.
    if (noop && keys.includes(noop)) {
      must(
        await world.admin
          .from("user_permissions")
          .insert({ user_id, permission_key: noop, granted: false }),
      );
    }
  }
}
