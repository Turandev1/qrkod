"use server";

// Profiles and Auth users are written with the service_role client, which bypasses RLS.
// The checks here are therefore the only guard: every action does its own, first.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { loginEmail, normalizePhone } from "@/lib/auth/identifier";
import { requirePermission } from "@/lib/auth/session";
import { field, isUuid, type FormState } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azUsers } from "@/lib/i18n/az/users";
import { disconnectChat } from "@/lib/notifications/connect";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isPhoneLogin, needsPhone } from "./account";

// Supabase has no "forever"; this is 100 years.
const BAN = "876000h";

type Failure = { code?: string; message: string };

function log(what: string, ...errors: Failure[]) {
  console.error(what, ...errors.map((e) => `${e.code ?? ""} ${e.message}`.trim()));
}

const refresh = () => revalidatePath("/admin/users", "layout");

/** Null when the database says yes, otherwise what to tell the user. */
function refusal({ data, error }: { data: boolean | null; error: Failure | null }): string | null {
  if (error) {
    log("Permission check failed:", error);
    return az.common.failed;
  }
  return data === true ? null : az.common.denied;
}

/** The signed-in user's client, if the database lets them change this account. */
async function guardAccount(id: string) {
  await requirePermission("users.edit");
  if (!isUuid(id)) return { error: az.common.denied };
  // As the signed-in user: the function judges auth.uid().
  const db = await createClient();
  const error = refusal(await db.rpc("can_manage_user", { target_id: id }));
  return error ? { error } : { db };
}

// Not trimmed, and never returned or logged.
const passwordFrom = (data: FormData) => String(data.get("password") ?? "");

function passwordProblem(password: string): string | null {
  if (password.length < 8) return azUsers.passwordShort;
  // The Auth server's limit is in bytes.
  if (new TextEncoder().encode(password).length > 72) return azUsers.passwordLong;
  return null;
}

export async function createUser(_previous: FormState, data: FormData): Promise<FormState> {
  await requirePermission("users.create");

  const fullName = field(data, "full_name");
  const roleId = field(data, "role_id");
  if (!fullName) return { error: azUsers.nameRequired };
  if (!isUuid(roleId)) return { error: azUsers.roleRequired };

  const db = await createClient();
  const refused = refusal(await db.rpc("can_manage_role", { target_role_id: roleId }));
  if (refused) return { error: refused };
  const byPhone = await needsPhone(db, roleId);
  if (byPhone === null) return { error: az.common.failed };

  const typedPhone = field(data, "phone");
  const phone = typedPhone ? normalizePhone(typedPhone) : null;
  if (typedPhone && !phone) return { error: az.common.invalidPhone };

  const typedEmail = field(data, "email");
  // Without the "@" test, loginEmail would read a number in the e-mail field as a phone login.
  const email = byPhone
    ? phone && loginEmail(phone)
    : typedEmail.includes("@") && loginEmail(typedEmail);
  if (!email) return { error: byPhone ? azUsers.phoneRequired : azUsers.emailInvalid };

  const password = passwordFrom(data);
  const problem = passwordProblem(password);
  if (problem) return { error: problem };

  const admin = createAdminClient();
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) {
    const { code } = created.error;
    if (code === "email_exists") {
      return { error: byPhone ? azUsers.phoneTaken : azUsers.emailTaken };
    }
    if (code === "validation_failed") return { error: azUsers.emailInvalid };
    if (code === "weak_password") return { error: azUsers.passwordWeak };
    log("Could not create the Auth user:", created.error);
    return { error: az.common.failed };
  }

  const { id } = created.data.user;
  const profile = await admin
    .from("profiles")
    .insert({ id, full_name: fullName, phone, role_id: roleId });
  if (profile.error) {
    const removed = await admin.auth.admin.deleteUser(id);
    if (removed.error) {
      log(`Auth user ${id} has no profile and could not be removed:`, profile.error, removed.error);
      return { error: azUsers.leftover };
    }
    // The phone is the only unique column a new profile can collide on.
    if (profile.error.code === "23505") return { error: azUsers.phoneTaken };
    log("Could not create the profile:", profile.error);
    return { error: az.common.failed };
  }

  refresh();
  redirect("/admin/users");
}

/** Name, phone and role. */
export async function updateUser(
  id: string,
  _previous: FormState,
  data: FormData,
): Promise<FormState> {
  const { db, error } = await guardAccount(id);
  if (!db) return { error };

  const fullName = field(data, "full_name");
  const roleId = field(data, "role_id");
  if (!fullName) return { error: azUsers.nameRequired };
  if (!isUuid(roleId)) return { error: azUsers.roleRequired };
  const typedPhone = field(data, "phone");
  const phone = typedPhone ? normalizePhone(typedPhone) : null;
  if (typedPhone && !phone) return { error: az.common.invalidPhone };

  const admin = createAdminClient();
  const [before, account] = await Promise.all([
    admin.from("profiles").select("full_name, phone, role_id").eq("id", id).single(),
    admin.auth.admin.getUserById(id),
  ]);
  const readError = before.error ?? account.error;
  if (readError || !before.data || !account.data.user) {
    if (readError) log("Could not read the account:", readError);
    return { error: az.common.failed };
  }

  if (roleId !== before.data.role_id) {
    const refused = refusal(await db.rpc("can_manage_role", { target_role_id: roleId }));
    if (refused) return { error: refused };
  }
  const byPhone = await needsPhone(db, roleId);
  if (byPhone === null) return { error: az.common.failed };

  const { email } = account.data.user;
  const phoneLogin = isPhoneLogin(email);
  if (!phone && (phoneLogin || byPhone)) return { error: azUsers.phoneRequired };

  // Profile first: its unique phone rejects a taken number before the login is touched.
  const profile = await admin
    .from("profiles")
    .update({ full_name: fullName, phone, role_id: roleId })
    .eq("id", id);
  if (profile.error) {
    if (profile.error.code === "23505") return { error: azUsers.phoneTaken };
    log("Could not update the profile:", profile.error);
    return { error: az.common.failed };
  }

  // Compared with the Auth address, not the old profile, so saving again repairs a mismatch.
  const newEmail = phoneLogin && phone ? loginEmail(phone) : null;
  if (newEmail && newEmail !== email) {
    const moved = await admin.auth.admin.updateUserById(id, {
      email: newEmail,
      email_confirm: true,
    });
    if (moved.error) {
      log("Could not change the login phone:", moved.error);
      const reverted = await admin.from("profiles").update(before.data).eq("id", id);
      refresh();
      if (!reverted.error) return { error: azUsers.loginPhoneFailed };
      log(`Profile ${id} no longer matches its login:`, reverted.error);
      return { error: azUsers.phoneMismatch };
    }
  }

  // A new number may mean the account was handed to another person.
  const handedOver = phone !== before.data.phone && !(await disconnectChat(id));

  refresh();
  return handedOver ? { error: azUsers.telegramKept } : { ok: az.common.saved };
}

export async function resetPassword(
  id: string,
  _previous: FormState,
  data: FormData,
): Promise<FormState> {
  const { db, error } = await guardAccount(id);
  if (!db) return { error };

  const password = passwordFrom(data);
  const problem = passwordProblem(password);
  if (problem) return { error: problem };

  const admin = createAdminClient();
  const changed = await admin.auth.admin.updateUserById(id, { password });
  if (changed.error) {
    if (changed.error.code === "weak_password") return { error: azUsers.passwordWeak };
    log("Could not change the password:", changed.error);
    return { error: az.common.failed };
  }
  // The person who knew the old password may also have connected their own Telegram.
  const disconnected = await disconnectChat(id);
  // After the change, so nobody can sign in again with the old password in between.
  const revoked = await admin.rpc("revoke_sessions", { target_id: id });
  if (revoked.error) {
    log(`Sessions of ${id} survived a password reset:`, revoked.error);
    return { error: azUsers.revokeFailed };
  }
  if (!disconnected) return { error: azUsers.telegramKept };
  return { ok: azUsers.passwordChanged };
}

export async function deactivateUser(id: string): Promise<FormState> {
  const { db, error } = await guardAccount(id);
  if (!db) return { error };

  const admin = createAdminClient();
  // Every step only takes access away, so each runs even if an earlier one failed.
  const profile = await admin.from("profiles").update({ is_active: false }).eq("id", id);
  const ban = await admin.auth.admin.updateUserById(id, { ban_duration: BAN });
  const revoked = await admin.rpc("revoke_sessions", { target_id: id });
  refresh();

  const failures = [profile.error, ban.error, revoked.error].filter((e) => e !== null);
  if (failures.length > 0) {
    log(`Deactivation of ${id} is incomplete:`, ...failures);
    return { error: azUsers.deactivateFailed };
  }
  return { ok: azUsers.deactivated };
}

export async function reactivateUser(id: string): Promise<FormState> {
  const { db, error } = await guardAccount(id);
  if (!db) return { error };

  const admin = createAdminClient();
  // In this order a failure stops before access comes back. Sessions go first: any that
  // survived a half-finished deactivation must not return with the account.
  const steps = [
    () => admin.rpc("revoke_sessions", { target_id: id }),
    () => admin.auth.admin.updateUserById(id, { ban_duration: "none" }),
    () => admin.from("profiles").update({ is_active: true }).eq("id", id),
  ];
  for (const step of steps) {
    const result = await step();
    if (result.error) {
      log(`Reactivation of ${id} failed:`, result.error);
      refresh();
      return { error: azUsers.activateFailed };
    }
  }
  refresh();
  return { ok: azUsers.activated };
}
