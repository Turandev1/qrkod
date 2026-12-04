import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth/actions";
import { homePathFor } from "@/lib/auth/home";
import { getCurrentUser } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";

export default async function HomePage() {
  const user = await getCurrentUser();
  const home = user && homePathFor(user);
  if (home && home !== "/") redirect(home);

  return (
    <main className="page">
      <h1>{az.appName}</h1>
      <p>{az.home.intro}</p>
      {user ? (
        // Signed in but without any section to open.
        <form action={signOut}>
          <button type="submit">{az.auth.signOut}</button>
        </form>
      ) : (
        <p>
          <Link href="/login">{az.home.login}</Link>
        </p>
      )}
    </main>
  );
}
