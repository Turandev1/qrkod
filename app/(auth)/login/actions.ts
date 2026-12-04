"use server";

import { redirect } from "next/navigation";
import { homePathFor } from "@/lib/auth/home";
import { loginEmail } from "@/lib/auth/identifier";
import { loadCurrentUser } from "@/lib/auth/load-user";
import type { CurrentUser } from "@/lib/auth/types";
import { az } from "@/lib/i18n/az";
import { createClient } from "@/lib/supabase/server";

export interface LoginState {
  error?: string;
  /** Echoed back so the field is not emptied after a failed attempt. */
  identifier?: string;
}

export async function signIn(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const identifier = String(formData.get("identifier") ?? "");
  const password = String(formData.get("password") ?? "");
  const fail = (error: string): LoginState => ({ error, identifier });

  const email = loginEmail(identifier);
  if (!email || !password) return fail(az.auth.invalid);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    // Every rejection of the credentials reads the same: no account enumeration.
    const { status } = error;
    if (status && status >= 400 && status < 500 && status !== 429) return fail(az.auth.invalid);
    console.error("Sign-in failed:", error.status, error.code, error.message);
    return fail(az.auth.unavailable);
  }

  let user: CurrentUser | null;
  try {
    user = await loadCurrentUser(supabase);
  } catch (cause) {
    console.error("Sign-in failed:", cause);
    await supabase.auth.signOut({ scope: "local" });
    return fail(az.auth.unavailable);
  }
  if (!user) {
    await supabase.auth.signOut({ scope: "local" });
    return fail(az.auth.inactive);
  }

  redirect(homePathFor(user));
}
