import { az } from "@/lib/i18n/az";

export default function HomePage() {
  return (
    <main className="page">
      <h1>{az.appName}</h1>
      <p>{az.home.intro}</p>
    </main>
  );
}
