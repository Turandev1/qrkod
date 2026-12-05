import Link from "next/link";
import { redirect } from "next/navigation";
import { homePathFor } from "@/lib/auth/home";
import { getCurrentUser } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { LoginForm } from "./login-form";
import styles from "./auth.module.css";

export default async function LoginPage() {
  // Yalnız aktiv istifadəçi yönləndirilir — deaktiv istifadəçi köhnə
  // cookie ilə dövrə vura bilməz.
  const user = await getCurrentUser();
  if (user) redirect(homePathFor(user));

  return (
    <main className={`page ${styles.page}`}>
      <div className={styles.card}>
        <Link href="/" className={styles.brand} aria-label={az.appName}>
          <span className={styles.brandMark} aria-hidden="true">
            {az.appName.charAt(0)}
          </span>
          {az.appName}
        </Link>

        <h1 className={styles.title}>{az.auth.title}</h1>

        <LoginForm />
      </div>
    </main>
  );
}