"use client";

import { az } from "@/lib/i18n/az";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="page">
      <h1>{az.error.title}</h1>
      <button type="button" onClick={() => retry()}>
        {az.error.retry}
      </button>
    </main>
  );
}
