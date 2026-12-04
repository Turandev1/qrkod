import { signOut } from "@/lib/auth/actions";
import type { CurrentUser } from "@/lib/auth/types";
import { az } from "@/lib/i18n/az";

export function SectionPlaceholder({ title, user }: { title: string; user: CurrentUser }) {
  return (
    <main className="page">
      <h1>{title}</h1>
      <p>{user.fullName}</p>
      <p>{az.sections.comingSoon}</p>
      <form action={signOut}>
        <button type="submit">{az.auth.signOut}</button>
      </form>
    </main>
  );
}
