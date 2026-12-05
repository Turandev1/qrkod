import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { requirePermission } from "@/lib/auth/session";
import { isUuid } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azUsers } from "@/lib/i18n/az/users";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { assignableRoles, isBanned, isPhoneLogin } from "../account";
import { deactivateUser, reactivateUser, resetPassword, updateUser } from "../actions";

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("users.edit");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const db = await createClient();
  const allowed = await db.rpc("can_manage_user", { target_id: id });
  if (allowed.error) throw new Error("Could not check the account", { cause: allowed.error });
  if (allowed.data !== true) notFound();

  const admin = createAdminClient();
  const [profile, account] = await Promise.all([
    admin.from("profiles").select("full_name, phone, role_id, is_active").eq("id", id).single(),
    admin.auth.admin.getUserById(id),
  ]);
  if (profile.error) throw new Error("Could not read the profile", { cause: profile.error });
  if (account.error) throw new Error("Could not read the account", { cause: account.error });

  const { full_name, phone, role_id, is_active } = profile.data;
  const { email, banned_until } = account.data.user;
  const phoneLogin = isPhoneLogin(email);
  const banned = isBanned(banned_until);
  const roles = await assignableRoles(db, role_id);
  // The profile and the ban can disagree after a failed step; then both buttons are offered.
  const canDeactivate = is_active || !banned;
  const partial = is_active === banned;

  return (
    <>
      <div className="page-head">
        <h1>{full_name}</h1>
        <Link href="/admin/users">{az.common.back}</Link>
      </div>
      <p>
        <span className="badge">{is_active ? azUsers.active : azUsers.inactive}</span>{" "}
        {!phoneLogin && `${azUsers.email}: ${email}`}
      </p>

      <div className="card-grid">
        <div className="card">
          <h2>{azUsers.details}</h2>
          <ActionForm action={updateUser.bind(null, id)} submitLabel={az.common.save}>
            <label>
              {azUsers.fullName}
              <input name="full_name" defaultValue={full_name} autoComplete="off" required />
            </label>
            <label>
              {phoneLogin ? azUsers.loginPhone : azUsers.contactPhone}
              <input
                name="phone"
                type="tel"
                defaultValue={phone ?? ""}
                autoComplete="off"
                required={phoneLogin}
              />
            </label>
            <label>
              {azUsers.role}
              <select name="role_id" defaultValue={role_id}>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </label>
          </ActionForm>
        </div>

        <div className="card">
          <h2>{azUsers.resetTitle}</h2>
          <p className="muted">{azUsers.resetHint}</p>
          <ActionForm
            action={resetPassword.bind(null, id)}
            submitLabel={azUsers.resetSubmit}
            resetOnSuccess
          >
            <label>
              {azUsers.newPassword}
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

        <div className="card">
          <h2>{azUsers.status}</h2>
          {/* The same form stays mounted when the state flips, so its message is not lost. */}
          <ActionForm
            action={(canDeactivate ? deactivateUser : reactivateUser).bind(null, id)}
            submitLabel={canDeactivate ? azUsers.deactivate : azUsers.activate}
            confirm={canDeactivate ? azUsers.deactivateConfirm : undefined}
            buttonClassName={canDeactivate ? "danger" : undefined}
          />
          {partial && (
            <ActionForm action={reactivateUser.bind(null, id)} submitLabel={azUsers.activate} />
          )}
        </div>
      </div>
    </>
  );
}
