import { redirect } from "next/navigation";
import { homePathFor } from "@/lib/auth/home";
import { getCurrentUser } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  // Only an active user is sent away, so a deactivated one with an old cookie cannot loop.
  const user = await getCurrentUser();
  if (user) redirect(homePathFor(user));

  return (
    <main className="page">
      <h1>{az.auth.title}</h1>
      <LoginForm />
    </main>
  );
}
