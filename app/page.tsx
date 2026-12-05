import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth/actions";
import { homePathFor } from "@/lib/auth/home";
import { getCurrentUser } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import styles from "./home.module.css";

export default async function HomePage() {
  const user = await getCurrentUser();
  const home = user && homePathFor(user);
  if (home && home !== "/") redirect(home);

  return (
    <main className="page page-center">
      <section className={styles.hero}>
        <span className={styles.brandMark} aria-hidden="true">
          {az.appName.charAt(0)}
        </span>
        <h1 className={styles.title}>{az.appName}</h1>
        <p className={styles.lede}>{az.home.intro}</p>

        <div className={styles.actions}>
          {user ? (
            // Daxil olub, amma açacaq bölmə yoxdur → çıxış.
            <form action={signOut}>
              <button type="submit" className="secondary">
                {az.auth.signOut}
              </button>
            </form>
          ) : (
            <Link href="/login" className="button">
              {az.home.login}
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}
