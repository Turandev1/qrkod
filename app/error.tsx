"use client";

import { az } from "@/lib/i18n/az";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="page page-center">
      <div className="card card-center">
        <span className="error-icon" aria-hidden="true">
          !
        </span>
        <h1>{az.error.title}</h1>
        <button type="button" onClick={() => retry()}>
          {az.error.retry}
        </button>
      </div>
    </main>
  );
}