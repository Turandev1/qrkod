"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  // "local": this device only. The cookies are cleared even if the Auth server is unreachable.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
