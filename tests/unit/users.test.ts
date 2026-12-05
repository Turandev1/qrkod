// The users section writes with the service_role client, so its own checks are the guard.
import { AuthApiError } from "@supabase/supabase-js";
import { beforeEach, describe, expect, test, vi } from "vitest";
import EditUserPage from "@/app/admin/users/[id]/page";
import {
  createUser,
  deactivateUser,
  reactivateUser,
  resetPassword,
  updateUser,
} from "@/app/admin/users/actions";
import NewUserPage from "@/app/admin/users/new/page";
import UsersPage from "@/app/admin/users/page";
import { azUsers } from "@/lib/i18n/az/users";
import { az } from "@/lib/i18n/az";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const ACTOR = "a0000000-0000-4000-8000-000000000001";
const TARGET = "a0000000-0000-4000-8000-000000000002";
const OFFICE = "d0000000-0000-4000-8000-000000000001";
const TECHNICIAN = "d0000000-0000-4000-8000-000000000002";
const PHONE_EMAIL = "994500000009@phone.qrservis.local";
const ALL = ["users.view", "users.create", "users.edit"];

const NOT_FOUND = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };
const TO_LIST = { digest: expect.stringContaining(";/admin/users;") };

type Answer = { data?: unknown; error: unknown };
const yes: Answer = { data: true, error: null };
const no: Answer = { data: false, error: null };
const broken: Answer = { data: null, error: { message: "db down" } };

/** The signed-in user's client: session, permissions and the database's yes/no functions. */
function userClient({ permissions = ALL, manageUser = yes, manageRole = yes } = {}) {
  const rpc = vi.fn<(name: string, args?: unknown) => Promise<Answer>>(async (name) => {
    if (name === "my_permissions") return { data: permissions, error: null };
    if (name === "manageable_user_ids") return { data: [], error: null };
    return name === "can_manage_user" ? manageUser : manageRole;
  });
  const from = (table: string) => {
    const filters: Record<string, string> = {};
    const query = {
      select: () => query,
      eq: (column: string, value: string) => {
        filters[column] = value;
        return query;
      },
      maybeSingle: async () => ({
        data: { full_name: "Actor", phone: null, is_active: true, deleted_at: null },
        error: null,
      }),
      then: (resolve: (answer: Answer) => void) => {
        expect(table).toBe("role_permissions");
        const works = filters.role_id === TECHNICIAN;
        resolve({ data: works ? [{ permission_key: "tickets.work" }] : [], error: null });
      },
    };
    return query;
  };
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: ACTOR } }, error: null }) },
    rpc,
    from,
  };
  vi.mocked(createClient).mockResolvedValue(client as never);
  return client;
}

/** The service_role client. Everything that changes something is recorded in `writes`. */
function adminClient({
  email = "target@example.test",
  profile = {} as Record<string, unknown>,
  /** Errors by write name; a list is consumed one call at a time. */
  fail = {} as Record<string, unknown>,
} = {}) {
  const writes: [string, unknown?][] = [];
  const write = (name: string, args: unknown, data: unknown = null) => {
    writes.push([name, args]);
    const planned = fail[name];
    const error = (Array.isArray(planned) ? planned.shift() : planned) ?? null;
    return Promise.resolve({ data: error ? { user: null } : data, error });
  };
  const row = {
    full_name: "Target",
    phone: null,
    role_id: OFFICE,
    is_active: true,
    ...profile,
  };
  const client = {
    auth: {
      admin: {
        getUserById: vi.fn(async () => ({ data: { user: { id: TARGET, email } }, error: null })),
        createUser: (args: unknown) => write("createUser", args, { user: { id: TARGET } }),
        deleteUser: (id: string) => write("deleteUser", id),
        updateUserById: (_id: string, args: Record<string, unknown>) =>
          write(Object.keys(args)[0], args),
      },
    },
    rpc: (name: string, args: unknown) => write(name, args),
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: row, error: null }) }) }),
      insert: (values: unknown) => write("insert", values),
      update: (values: unknown) => ({ eq: () => write("update", values) }),
      // telegram_links of the account.
      delete: () => ({ eq: () => write("unlink", TARGET) }),
    }),
  };
  vi.mocked(createAdminClient).mockReturnValue(client as never);
  return { client, writes, names: () => writes.map(([name]) => name) };
}

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

const PASSWORD = "secret-pass-1";
const newOffice = {
  full_name: "New Person",
  role_id: OFFICE,
  email: "New@Example.test",
  phone: "",
  password: PASSWORD,
};
const newTechnician = { ...newOffice, role_id: TECHNICIAN, email: "", phone: "050 000 00 09" };
const edit = { full_name: "Renamed", role_id: OFFICE, phone: "" };

const create = (fields: Record<string, string> = newOffice) => createUser({}, form(fields));
const update = (fields: Record<string, string> = edit) => updateUser(TARGET, {}, form(fields));
const reset = (password = PASSWORD) => resetPassword(TARGET, {}, form({ password }));

const CHANGES = [
  ["updateUser", () => update()],
  ["resetPassword", () => reset()],
  ["deactivateUser", () => deactivateUser(TARGET)],
  ["reactivateUser", () => reactivateUser(TARGET)],
] as const;

let logged: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.mocked(createClient).mockReset();
  vi.mocked(createAdminClient).mockReset();
  logged = vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("without the permission", () => {
  const actions: [string, string, () => Promise<unknown>][] = [
    ["createUser", "users.create", () => create()],
    ...CHANGES.map(([name, run]): (typeof actions)[number] => [name, "users.edit", run]),
  ];
  test.each(actions)("%s is a 404 without %s", async (_, needed, run) => {
    userClient({ permissions: ALL.filter((p) => p !== needed) });
    await expect(run()).rejects.toMatchObject(NOT_FOUND);
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  test.each([
    ["list", "users.view", () => UsersPage()],
    ["new", "users.create", () => NewUserPage()],
    ["edit", "users.edit", () => EditUserPage({ params: Promise.resolve({ id: TARGET }) })],
  ])("the %s page is a 404 without %s", async (_, needed, render) => {
    userClient({ permissions: ALL.filter((p) => p !== needed) });
    await expect(render()).rejects.toMatchObject(NOT_FOUND);
    expect(createAdminClient).not.toHaveBeenCalled();
  });
});

describe("when the database says no", () => {
  test.each(CHANGES)("%s refuses a user it may not manage", async (_, run) => {
    const db = userClient({ manageUser: no });
    await expect(run()).resolves.toEqual({ error: az.common.denied });
    expect(db.rpc).toHaveBeenCalledWith("can_manage_user", { target_id: TARGET });
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  test.each(CHANGES)("%s treats a failed check as a refusal", async (_, run) => {
    userClient({ manageUser: broken });
    await expect(run()).resolves.toEqual({ error: az.common.failed });
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  test("the edit page of a user that may not be managed is a 404", async () => {
    userClient({ manageUser: no });
    await expect(EditUserPage({ params: Promise.resolve({ id: TARGET }) })).rejects.toMatchObject(
      NOT_FOUND,
    );
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  test.each([
    [no, az.common.denied],
    [broken, az.common.failed],
  ])("createUser refuses a role it may not give (%o)", async (manageRole, error) => {
    const db = userClient({ manageRole });
    await expect(create()).resolves.toEqual({ error });
    expect(db.rpc).toHaveBeenCalledWith("can_manage_role", { target_role_id: OFFICE });
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  test.each([
    [no, az.common.denied],
    [broken, az.common.failed],
  ])("updateUser writes nothing for a role it may not give (%o)", async (manageRole, error) => {
    userClient({ manageRole });
    const admin = adminClient();
    await expect(update({ ...edit, role_id: TECHNICIAN })).resolves.toEqual({ error });
    expect(admin.writes).toEqual([]);
  });

  test("an id that is not a uuid is refused", async () => {
    userClient();
    await expect(deactivateUser("nope")).resolves.toEqual({ error: az.common.denied });
    expect(createAdminClient).not.toHaveBeenCalled();
  });
});

describe("createUser", () => {
  test("creates an e-mail login with its profile", async () => {
    userClient();
    const admin = adminClient();
    await expect(create()).rejects.toMatchObject(TO_LIST);
    expect(admin.writes).toEqual([
      ["createUser", { email: "new@example.test", password: PASSWORD, email_confirm: true }],
      ["insert", { id: TARGET, full_name: "New Person", phone: null, role_id: OFFICE }],
    ]);
  });

  test("gives a technician a phone login and a normalised phone", async () => {
    userClient();
    const admin = adminClient();
    await expect(create(newTechnician)).rejects.toMatchObject(TO_LIST);
    expect(admin.writes[0][1]).toMatchObject({ email: PHONE_EMAIL });
    expect(admin.writes[1][1]).toMatchObject({ phone: "+994500000009" });
  });

  test.each([
    ["a technician without a phone", { ...newTechnician, phone: "" }, azUsers.phoneRequired],
    ["no e-mail", { ...newOffice, email: "" }, azUsers.emailInvalid],
    ["a number as the e-mail", { ...newOffice, email: "0500000009" }, azUsers.emailInvalid],
    ["the internal domain", { ...newOffice, email: PHONE_EMAIL }, azUsers.emailInvalid],
    ["a bad phone", { ...newOffice, phone: "123" }, az.common.invalidPhone],
    ["a short password", { ...newOffice, password: "1234567" }, azUsers.passwordShort],
    ["a long password", { ...newOffice, password: "ə".repeat(37) }, azUsers.passwordLong],
  ])("refuses %s", async (_, fields, error) => {
    userClient();
    await expect(create(fields)).resolves.toEqual({ error });
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  test.each([
    [newOffice, azUsers.emailTaken],
    [newTechnician, azUsers.phoneTaken],
  ])("names the duplicate login", async (fields, error) => {
    userClient();
    const admin = adminClient({ fail: { createUser: new AuthApiError("x", 422, "email_exists") } });
    await expect(create(fields)).resolves.toEqual({ error });
    expect(admin.names()).toEqual(["createUser"]);
  });

  test.each([
    [{ code: "23505", message: "duplicate" }, azUsers.phoneTaken],
    [{ code: "XX000", message: "boom" }, az.common.failed],
  ])("removes the Auth user when the profile cannot be created (%o)", async (insert, error) => {
    userClient();
    const admin = adminClient({ fail: { insert } });
    await expect(create()).resolves.toEqual({ error });
    expect(admin.writes.at(-1)).toEqual(["deleteUser", TARGET]);
  });

  test("says so when the Auth user cannot be removed either", async () => {
    userClient();
    adminClient({ fail: { insert: { message: "boom" }, deleteUser: { message: "boom" } } });
    await expect(create()).resolves.toEqual({ error: azUsers.leftover });
    expect(JSON.stringify(logged.mock.calls)).not.toContain(PASSWORD);
  });
});

describe("updateUser", () => {
  const technician = {
    email: PHONE_EMAIL,
    profile: { phone: "+994500000009", role_id: TECHNICIAN },
  };
  const moved = { full_name: "Renamed", role_id: TECHNICIAN, phone: "050 000 00 08" };

  test("moves the login together with the phone", async () => {
    userClient();
    const admin = adminClient(technician);
    await expect(update(moved)).resolves.toEqual({ ok: az.common.saved });
    expect(admin.writes).toEqual([
      ["update", { full_name: "Renamed", phone: "+994500000008", role_id: TECHNICIAN }],
      ["email", { email: "994500000008@phone.qrservis.local", email_confirm: true }],
      ["unlink", TARGET],
      ["update", { telegram_chat_id: null }],
    ]);
  });

  test("puts the profile back when the login cannot be moved", async () => {
    userClient();
    const admin = adminClient({ ...technician, fail: { email: { message: "boom" } } });
    await expect(update(moved)).resolves.toEqual({ error: azUsers.loginPhoneFailed });
    expect(admin.writes.at(-1)).toEqual(["update", expect.objectContaining(technician.profile)]);
  });

  test("says so when the profile cannot be put back", async () => {
    userClient();
    adminClient({
      ...technician,
      fail: { email: { message: "boom" }, update: [null, { message: "boom" }] },
    });
    await expect(update(moved)).resolves.toEqual({ error: azUsers.phoneMismatch });
  });

  test("leaves the login alone when the phone is taken", async () => {
    userClient();
    const admin = adminClient({ ...technician, fail: { update: { code: "23505", message: "" } } });
    await expect(update(moved)).resolves.toEqual({ error: azUsers.phoneTaken });
    expect(admin.names()).toEqual(["update"]);
  });

  test("keeps the login method of an e-mail account that gets a phone", async () => {
    userClient();
    const admin = adminClient();
    await expect(update(moved)).resolves.toEqual({ ok: az.common.saved });
    expect(admin.names()).toEqual(["update", "unlink", "update"]);
  });

  test.each([
    ["a role with tickets.work", {}, { ...edit, role_id: TECHNICIAN }],
    ["a phone login", technician, edit],
  ])("requires a phone for %s", async (_, account, fields) => {
    userClient();
    const admin = adminClient(account);
    await expect(update(fields)).resolves.toEqual({ error: azUsers.phoneRequired });
    expect(admin.writes).toEqual([]);
  });

  test("says so when the old Telegram chat stays connected", async () => {
    userClient();
    adminClient({ ...technician, fail: { unlink: { message: "boom" } } });
    await expect(update(moved)).resolves.toEqual({ error: azUsers.telegramKept });
  });

  test("does not ask about a role that does not change", async () => {
    const db = userClient({ manageRole: no });
    adminClient();
    await expect(update()).resolves.toEqual({ ok: az.common.saved });
    expect(db.rpc).not.toHaveBeenCalledWith("can_manage_role", expect.anything());
  });
});

describe("deactivate, reactivate, reset", () => {
  const failure = { message: "boom" };

  test("deactivate switches the profile off, bans and revokes", async () => {
    userClient();
    const admin = adminClient();
    await expect(deactivateUser(TARGET)).resolves.toEqual({ ok: azUsers.deactivated });
    expect(admin.writes).toEqual([
      ["update", { is_active: false }],
      ["ban_duration", { ban_duration: "876000h" }],
      ["revoke_sessions", { target_id: TARGET }],
    ]);
  });

  test.each(["update", "ban_duration", "revoke_sessions"])(
    "deactivate still does the other steps and reports when %s fails",
    async (step) => {
      userClient();
      const admin = adminClient({ fail: { [step]: failure } });
      await expect(deactivateUser(TARGET)).resolves.toEqual({ error: azUsers.deactivateFailed });
      expect(admin.names()).toEqual(["update", "ban_duration", "revoke_sessions"]);
      expect(logged).toHaveBeenCalled();
    },
  );

  test("reactivate revokes old sessions, lifts the ban, then switches on", async () => {
    userClient();
    const admin = adminClient();
    await expect(reactivateUser(TARGET)).resolves.toEqual({ ok: azUsers.activated });
    expect(admin.writes).toEqual([
      ["revoke_sessions", { target_id: TARGET }],
      ["ban_duration", { ban_duration: "none" }],
      ["update", { is_active: true }],
    ]);
  });

  test.each([
    ["revoke_sessions", ["revoke_sessions"]],
    ["ban_duration", ["revoke_sessions", "ban_duration"]],
  ])("reactivate stops when %s fails", async (step, done) => {
    userClient();
    const admin = adminClient({ fail: { [step]: failure } });
    await expect(reactivateUser(TARGET)).resolves.toEqual({ error: azUsers.activateFailed });
    expect(admin.names()).toEqual(done);
  });

  test("reset sets the password, forgets Telegram and revokes the sessions", async () => {
    userClient();
    const admin = adminClient();
    await expect(reset()).resolves.toEqual({ ok: azUsers.passwordChanged });
    expect(admin.writes).toEqual([
      ["password", { password: PASSWORD }],
      ["unlink", TARGET],
      ["update", { telegram_chat_id: null }],
      ["revoke_sessions", { target_id: TARGET }],
    ]);
  });

  test("reset reports sessions it could not revoke, without logging the password", async () => {
    userClient();
    adminClient({ fail: { revoke_sessions: failure } });
    await expect(reset()).resolves.toEqual({ error: azUsers.revokeFailed });
    expect(logged).toHaveBeenCalled();
    expect(JSON.stringify(logged.mock.calls)).not.toContain(PASSWORD);
  });

  test("reset reports a password that was not changed", async () => {
    userClient();
    const admin = adminClient({ fail: { password: failure } });
    await expect(reset()).resolves.toEqual({ error: az.common.failed });
    expect(admin.names()).toEqual(["password"]);
  });

  test("reset refuses a short password", async () => {
    userClient();
    await expect(reset("1234567")).resolves.toEqual({ error: azUsers.passwordShort });
    expect(createAdminClient).not.toHaveBeenCalled();
  });
});

describe("the list page", () => {
  test.each([
    ["stops once the total is read", 1, 1],
    ["without a total, reads until an empty page", 0, 2],
  ])("%s", async (_, total, calls) => {
    const db = userClient();
    const rows = {
      select: () => rows,
      is: () => rows,
      order: () => rows,
      range: async () => ({ data: [], error: null }),
    };
    // The signed-in user's own profile first, then the list.
    const own = db.from;
    let profileReads = 0;
    db.from = ((table: string) => (profileReads++ === 0 ? own(table) : rows)) as never;
    const listUsers = vi.fn(async ({ page }: { page: number }) => ({
      data: { users: page === 1 ? [{ id: TARGET, email: "a@example.test" }] : [], total },
      error: null,
    }));
    vi.mocked(createAdminClient).mockReturnValue({ auth: { admin: { listUsers } } } as never);

    await UsersPage();
    expect(listUsers).toHaveBeenCalledTimes(calls);
    // One question for the whole list, not one per account.
    expect(db.rpc).toHaveBeenCalledWith("manageable_user_ids");
    expect(db.rpc).not.toHaveBeenCalledWith("can_manage_user", expect.anything());
  });
});
