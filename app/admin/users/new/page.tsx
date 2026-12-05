import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azUsers } from "@/lib/i18n/az-users";
import { createClient } from "@/lib/supabase/server";
import { assignableRoles } from "../account";
import { createUser } from "../actions";

export default async function NewUserPage() {
  await requirePermission("users.create");
  const roles = await assignableRoles(await createClient());

  return (
    <>
      <div className="page-head">
        <h1>{azUsers.newTitle}</h1>
        <Link href="/admin/users">{az.common.back}</Link>
      </div>
      <div className="card">
        <ActionForm action={createUser} submitLabel={az.common.add}>
          <label>
            {azUsers.fullName}
            <input name="full_name" autoComplete="off" required />
          </label>
          <label>
            {azUsers.role}
            <select name="role_id" defaultValue="" required>
              <option value="" disabled>
                {azUsers.chooseRole}
              </option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name} ({role.byPhone ? azUsers.byPhone : azUsers.byEmail})
                </option>
              ))}
            </select>
          </label>
          <p className="muted">{azUsers.createHint}</p>
          <label>
            {azUsers.email}
            <input name="email" type="email" autoComplete="off" />
          </label>
          <label>
            {azUsers.phone}
            <input name="phone" type="tel" autoComplete="off" />
          </label>
          <label>
            {azUsers.password}
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
            <span className="muted">{azUsers.passwordHint}</span>
          </label>
        </ActionForm>
      </div>
    </>
  );
}
