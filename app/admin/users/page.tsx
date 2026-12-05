import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azUsers } from "@/lib/i18n/az/users";
import { createAdminClient } from "@/lib/supabase/admin";
import { selectAll } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import { isPhoneLogin } from "./account";

/** Auth e-mail of every account. Only for a caller whose permission was checked. */
async function authEmails() {
  const admin = createAdminClient();
  const emails = new Map<string, string>();
  // Until an empty page: the client's own nextPage is wrong past page 9.
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error("Could not read the accounts", { cause: error });
    if (data.users.length === 0) return emails;
    for (const account of data.users) emails.set(account.id, account.email ?? "");
  }
}

function loginText(email: string | undefined) {
  if (!email) return "—";
  return isPhoneLogin(email)
    ? `${azUsers.phone}: +${email.split("@")[0]}`
    : `${azUsers.email}: ${email}`;
}

export default async function UsersPage() {
  const user = await requirePermission("users.view");
  const db = await createClient();
  const [people, emails] = await Promise.all([
    selectAll((from, to) =>
      db
        .from("profiles")
        .select("id, full_name, is_active, roles(name)")
        .is("deleted_at", null)
        .order("full_name")
        .order("id")
        .range(from, to),
    ),
    authEmails(),
  ]);

  const editable = new Set<string>();
  if (user.permissions.has("users.edit")) {
    await Promise.all(
      people.map(async ({ id }) => {
        const { data, error } = await db.rpc("can_manage_user", { target_id: id });
        if (error) throw new Error("Could not check the account", { cause: error });
        if (data === true) editable.add(id);
      }),
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>{azUsers.title}</h1>
        {user.permissions.has("users.create") && (
          <Link href="/admin/users/new" className="button">
            {azUsers.newTitle}
          </Link>
        )}
      </div>
      {people.length === 0 ? (
        <p className="muted">{az.common.empty}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{azUsers.fullName}</th>
                <th>{azUsers.login}</th>
                <th>{azUsers.role}</th>
                <th>{azUsers.status}</th>
                <th>{az.common.actions}</th>
              </tr>
            </thead>
            <tbody>
              {people.map((person) => (
                <tr key={person.id}>
                  <td>{person.full_name}</td>
                  <td>{loginText(emails.get(person.id))}</td>
                  <td>{person.roles.name}</td>
                  <td>
                    <span className="badge">
                      {person.is_active ? azUsers.active : azUsers.inactive}
                    </span>
                  </td>
                  <td>
                    {editable.has(person.id) && (
                      <Link className="button secondary small" href={`/admin/users/${person.id}`}>
                        {az.common.edit}
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
