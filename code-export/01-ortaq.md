# Ortaq kod: bir neçə səhifənin istifadə etdiyi fayllar

Başqa fayllar bu koda yalnız istinad edir.

## İstinadlar (kod burada təkrarlanmır)

Bu fayldakı kodun birbaşa və ya dolayı istifadə etdiyi, başqa faylda yerləşən kod:

- [04-admin.md](04-admin.md): `app/admin/page.tsx`, `app/reports/page.tsx`, `components/section-placeholder.tsx`
- [06-dispetcer.md](06-dispetcer.md): `app/dispatch/[id]/history.ts`, `app/dispatch/[id]/page.tsx`, `app/dispatch/[id]/ticket-action.tsx`, `app/dispatch/dispatch.module.css`, `app/dispatch/filters.ts`, `app/dispatch/page.tsx`, `lib/i18n/az-dispatch.ts`, `lib/tickets/technicians.ts`
- [07-texnik.md](07-texnik.md): `app/tech/[id]/page.tsx`, `app/tech/helpers.ts`, `app/tech/page.tsx`, `app/tech/tech.module.css`
- [08-verilenler-bazasi.md](08-verilenler-bazasi.md): `lib/supabase/database.types.ts`

## `app/admin/customers/matches.ts`

İstifadə edir: Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Dispetçer paneli

```ts
// Dotted and dotless i are folded together, so "KLIMASAN" is found by "klimasan".
const fold = (text: string) => text.toLocaleLowerCase("az").replaceAll("ı", "i");

/** Does any of the values contain the search text? An empty search matches everything. */
export function matches(query: string, ...values: (string | null | undefined)[]): boolean {
  const needle = fold(query);
  return values.some((value) => fold(value ?? "").includes(needle));
}
```

## `app/error.tsx`

```tsx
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
```

## `app/globals.css`

```css
/* Global design system: tokens, base elements, the sidebar frame and shared blocks. */

/* ------------------------------------------------------------
   1. Design Tokens
   ------------------------------------------------------------ */
:root {
  color-scheme: light dark;

  /* Surfaces */
  --bg:              #eef2f7;   /* page backdrop */
  --bg-subtle:       #f7f9fc;   /* secondary panels / zebra rows */
  --surface:         #ffffff;   /* card surfaces */
  --surface-alt:     #f8fafc;   /* inset areas */

  /* Borders — fixed slate values (no color-mix) so borders stay
     crisp and predictable. */
  --border:          #e2e8f0;
  --border-strong:   #cbd5e1;

  /* Typography */
  --text:            #0f172a;   /* primary */
  --text-secondary:  #475569;   /* helper / secondary */
  --text-muted:      #64748b;

  /* Accents & status — same token names, refined values */
  --accent:          #1d4ed8;
  --accent-hover:    #1e40af;
  --accent-soft:     #eff6ff;
  --accent-contrast: #ffffff;

  --danger:          #b91c1c;
  --danger-hover:    #991b1b;
  --danger-soft:     #fef2f2;
  --danger-border:   #fecaca;

  --success:         #15803d;
  --success-soft:    #f0fdf4;
  --success-border:  #bbf7d0;

  --warning:         #b45309;
  --warning-soft:    #fffbeb;

  /* Radius & elevation */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --shadow-card: 0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.06);
  --shadow-card-hover: 0 4px 14px rgba(15, 23, 42, 0.08);
  --shadow-focus: 0 0 0 3px rgba(29, 78, 216, 0.28);

  /* Spacing scale */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-8: 2rem;

  /* Touch target */
  --touch: 44px;
}

/* Dark mode — same token names, deeper surfaces and brighter accents.
   Kept opt-in so the light palette stays the default on legacy devices. */
@media (prefers-color-scheme: dark) {
  :root {
    --bg:              #0b1220;
    --bg-subtle:       #0f172a;
    --surface:         #111c2e;
    --surface-alt:     #0f172a;

    --border:          #1e293b;
    --border-strong:   #334155;

    --text:            #e2e8f0;
    --text-secondary:  #a7b5ca;
    --text-muted:      #8798ae;

    --accent:          #3b82f6;
    --accent-hover:    #60a5fa;
    --accent-soft:     #172554;
    --accent-contrast: #08111f;

    --danger:          #f87171;
    --danger-hover:    #fca5a5;
    --danger-soft:     #2a1416;
    --danger-border:   #7f1d1d;

    --success:         #4ade80;
    --success-soft:    #0f2418;
    --success-border:  #14532d;

    --warning:         #fbbf24;
    --warning-soft:    #2a2110;

    --shadow-card: 0 1px 2px rgba(0, 0, 0, 0.45), 0 1px 3px rgba(0, 0, 0, 0.35);
    --shadow-card-hover: 0 6px 20px rgba(0, 0, 0, 0.5);
    --shadow-focus: 0 0 0 3px rgba(59, 130, 246, 0.4);
  }
}

/* ------------------------------------------------------------
   2. Base
   ------------------------------------------------------------ */
*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  -webkit-text-size-adjust: 100%;
  scroll-behavior: smooth;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  font-size: 16px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
  overflow-wrap: break-word;
}

h1, h2, h3 {
  color: var(--text);
  line-height: 1.25;
  letter-spacing: -0.015em;
}
h1 { font-size: clamp(1.375rem, 1.2rem + 0.8vw, 1.75rem); font-weight: 700; margin: 0 0 var(--space-4); }
h2 { font-size: 1.1875rem; font-weight: 600; margin: 0 0 var(--space-3); }
h3 { font-size: 1.0625rem; font-weight: 600; margin: 0 0 var(--space-2); }

p { margin: 0 0 var(--space-3); }

a {
  color: var(--accent);
  text-decoration-thickness: 1px;
  text-underline-offset: 2px;
  transition: color 0.15s ease;
}
a:hover { color: var(--accent-hover); }
a:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus);
  border-radius: var(--radius-sm);
}

::selection {
  background: var(--accent);
  color: var(--accent-contrast);
}

/* ------------------------------------------------------------
   3. Page container
   ------------------------------------------------------------ */
.page {
  max-width: 26rem;
  margin: 0 auto;
  padding: clamp(2rem, 5vw, 3.5rem) 1rem;
}

/* Full-viewport centred column (login, error, placeholders). */
.page-center {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 1.5rem;
}
.page-center > * { width: 100%; }

/* ------------------------------------------------------------
   4. Forms
   ------------------------------------------------------------ */
.form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form label,
label {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.9375rem;
  font-weight: 500;
  color: var(--text);
}

/* Shared input styling — kept as bare element selectors so the
   existing markup needs no changes. */
input,
select,
textarea {
  width: 100%;
  min-height: var(--touch);
  padding: 0.6rem 0.75rem;
  font: inherit;
  font-size: 1rem;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
  overflow-wrap: anywhere;
}

textarea {
  resize: vertical;
  min-height: 7rem;
}

input:hover,
select:hover,
textarea:hover {
  border-color: var(--text-muted);
}

input:focus-visible,
select:focus-visible,
textarea:focus-visible {
  outline: none;
  border-color: var(--accent);
  box-shadow: var(--shadow-focus);
}

/* File input: keep native control, but align its height */
input[type="file"] {
  padding: 0.5rem 0.75rem;
  cursor: pointer;
}

/* Radio / checkbox: comfortable hit area, accent color */
input[type="radio"],
input[type="checkbox"] {
  width: 1.25rem;
  height: 1.25rem;
  min-height: 0;
  padding: 0;
  accent-color: var(--accent);
  cursor: pointer;
}

label:has(> input[type="checkbox"]) {
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}

.form-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

small.muted,
.muted {
  color: var(--text-secondary);
  font-size: 0.875rem;
  font-weight: 400;
  opacity: 1; /* override old .muted { opacity: 0.7 } so helper text stays readable */
}
p.muted { margin: 0; }

/* ------------------------------------------------------------
   5. Buttons
   ------------------------------------------------------------ */
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: var(--touch);
  padding: 0.65rem 1rem;
  font: inherit;
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--accent-contrast);
  background: var(--accent);
  border: 1px solid var(--accent);
  border-radius: var(--radius-sm);
  box-shadow: 0 1px 1px rgba(15, 23, 42, 0.05);
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease, transform 0.06s ease;
  -webkit-tap-highlight-color: transparent;
}

button:hover:not(:disabled) {
  background: var(--accent-hover);
  border-color: var(--accent-hover);
}

button:active:not(:disabled) {
  transform: translateY(1px);
}

button:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus);
}

button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

button.danger {
  background: var(--danger);
  border-color: var(--danger);
  color: var(--accent-contrast);
}
button.danger:hover:not(:disabled) {
  background: var(--danger-hover);
  border-color: var(--danger-hover);
}

/* Anchor styled as a button. */
.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: var(--touch);
  padding: 0.65rem 1rem;
  font-size: 0.9375rem;
  font-weight: 600;
  border: 1px solid var(--accent);
  border-radius: var(--radius-sm);
  background: var(--accent);
  color: var(--accent-contrast);
  text-decoration: none;
  transition: background-color 0.15s ease;
}
.button:hover { background: var(--accent-hover); color: var(--accent-contrast); }
.button:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus);
}

button.secondary,
.button.secondary {
  color: var(--text);
  background: var(--surface);
  border-color: var(--border-strong);
}

button.secondary:hover:not(:disabled),
.button.secondary:hover {
  color: var(--text);
  background: var(--bg-subtle);
  border-color: var(--text-muted);
}

button.small,
.button.small {
  min-height: 2.25rem;
  padding: 0.35rem 0.75rem;
  font-size: 0.875rem;
}

/* Inline loading indicator used by ActionForm. */
.spinner {
  flex: none;
  width: 1em;
  height: 1em;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .spinner { animation-duration: 1.6s; }
  * { scroll-behavior: auto !important; }
}

/* ------------------------------------------------------------
   6. Status text — keep original hooks
   ------------------------------------------------------------ */
.error {
  color: var(--danger);
  background: var(--danger-soft);
  border: 1px solid var(--danger-border);
  border-radius: var(--radius-sm);
  padding: var(--space-3) var(--space-4);
  font-size: 0.9375rem;
  font-weight: 500;
}
p.error { margin: 0; }

.success {
  color: var(--success);
  background: var(--success-soft);
  border: 1px solid var(--success-border);
  border-radius: var(--radius-sm);
  padding: var(--space-3) var(--space-4);
  font-size: 0.9375rem;
  font-weight: 600;
}
p.success { margin: 0; }

/* Generic status/alert blocks. Excludes .error/.success so those
   keep their own colour treatment. */
[role="status"]:not(.success, .error, .empty, :empty) {
  color: var(--text-secondary);
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: var(--space-3) var(--space-4);
  font-size: 0.9375rem;
}

/* ------------------------------------------------------------
   7. Shell & sidebar (components/panel-shell.tsx)
   ------------------------------------------------------------ */
.shell {
  min-height: 100dvh;
  display: grid;
  grid-template-columns: 15rem minmax(0, 1fr);
}

.sidebar {
  position: sticky;
  top: 0;
  z-index: 20;
  height: 100dvh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-4) var(--space-3);
  background: var(--surface);
  border-right: 1px solid var(--border);
}

.sidebar .brand {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.35rem 0.75rem;
  font-weight: 700;
  font-size: 1.0625rem;
  color: var(--text);
  text-decoration: none;
  letter-spacing: -0.015em;
}
.sidebar .brand::before {
  content: "";
  flex: none;
  width: 0.65rem;
  height: 0.65rem;
  border-radius: 3px;
  background: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.sidebar__toggle { display: none; }

.sidebar__menu {
  flex: 1 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.sidebar nav {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.sidebar nav a {
  display: flex;
  align-items: center;
  min-height: 2.5rem;
  padding: 0.4rem 0.75rem;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  font-size: 0.9375rem;
  font-weight: 500;
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease;
}
.sidebar nav a:hover {
  background: var(--bg-subtle);
  color: var(--text);
}
.sidebar nav a[aria-current="page"] {
  background: var(--accent);
  color: var(--accent-contrast);
}

/* Signed-in user and sign-out, at the bottom. */
.sidebar__user {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: auto;
  padding-top: var(--space-3);
  border-top: 1px solid var(--border);
}
.sidebar__user .who {
  padding: 0 0.75rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text-secondary);
  font-size: 0.875rem;
  font-weight: 500;
}
.sidebar__user form { margin: 0; }
.sidebar__user button { width: 100%; }

/* ------------------------------------------------------------
   8. Content, page head & toolbar
   ------------------------------------------------------------ */
.content {
  width: 100%;
  max-width: 80rem;
  min-width: 0;
  margin: 0 auto;
  padding: var(--space-6) var(--space-8) 3rem;
}

.content > h2 { margin-top: var(--space-8); }

/* Title on the left, the main action on the right. */
.page-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: var(--space-5);
}
.page-head h1 { margin: 0; }

.page-head__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

/* The "back" link of a page head looks like a secondary button. */
.page-head > a:not(.button) {
  display: inline-flex;
  align-items: center;
  min-height: 2.25rem;
  padding: 0.35rem 0.75rem;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  color: var(--text);
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
}
.page-head > a:not(.button):hover { background: var(--bg-subtle); }

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

/* A filter bar: fields sit side by side instead of each taking a full row. */
form.toolbar {
  padding: var(--space-3);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
}
.toolbar input:not([type="checkbox"], [type="radio"]),
.toolbar select {
  width: auto;
  max-width: 100%;
}
.toolbar input[type="search"] { flex: 1 1 16rem; }
.toolbar label {
  flex-direction: row;
  align-items: center;
  gap: 0.4rem;
}

.toolbar__count {
  margin-left: auto;
  color: var(--text-muted);
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
}

/* Two or more views of one list. */
.segmented {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 3px;
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}
.segmented a {
  padding: 0.35rem 0.75rem;
  border-radius: 6px;
  color: var(--text-secondary);
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
}
.segmented a[aria-current="page"] {
  background: var(--surface);
  color: var(--text);
  font-weight: 600;
  box-shadow: var(--shadow-card);
}

.row-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.row-actions .form {
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

/* ------------------------------------------------------------
   9. Tables — crisp, readable, tabular numerics
   ------------------------------------------------------------ */
.table-wrap {
  overflow-x: auto;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9375rem;
}

thead th {
  position: sticky;
  top: 0;
  z-index: 1;
  background: var(--bg-subtle);
  color: var(--text-secondary);
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  white-space: nowrap;
}

th,
td {
  padding: 0.7rem 0.9rem;
  border-bottom: 1px solid var(--border);
  text-align: left;
  vertical-align: middle;
}

thead th:first-child { border-top-left-radius: var(--radius-md); }
thead th:last-child  { border-top-right-radius: var(--radius-md); }

tbody tr:last-child td { border-bottom: 0; }

tbody tr { transition: background-color 0.12s ease; }
tbody tr:hover { background: var(--bg-subtle); }

/* Numeric cells line up cleanly (IDs, counts, statuses). */
td {
  font-variant-numeric: tabular-nums;
}

/* ------------------------------------------------------------
   10. Badges
   ------------------------------------------------------------ */
.badge {
  display: inline-block;
  padding: 0.1rem 0.55rem;
  border: 1px solid var(--border-strong);
  border-radius: 999px;
  background: var(--surface);
  color: var(--text-secondary);
  font-size: 0.85em;
  font-weight: 500;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* ------------------------------------------------------------
   11. Cards
   ------------------------------------------------------------ */
.card {
  max-width: 28rem;
  margin-bottom: 1.5rem;
  padding: 1.25rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
}

.card h2 {
  margin-top: 0;
  font-size: 1.0625rem;
}

.card > :last-child { margin-bottom: 0; }

/* Several cards side by side. */
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(18rem, 100%), 1fr));
  align-items: start;
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}
.card-grid > .card {
  max-width: none;
  margin: 0;
}

/* A card that is a link to a section. */
a.tile {
  color: var(--text);
  font-weight: 600;
  text-decoration: none;
}
a.tile:hover {
  color: var(--accent);
  border-color: var(--accent);
  box-shadow: var(--shadow-card-hover);
}

/* Centred card layout (error page, placeholders, empty states). */
.card-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  text-align: center;
}
.card-center h1,
.card-center h2 { margin: 0; }
.card-center > form,
.card-center > button,
.card-center > .button { width: 100%; }

/* Decorative icon bubble used on the error page. */
.error-icon {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 50%;
  background: var(--danger-soft);
  border: 1px solid var(--danger-border);
  color: var(--danger);
  font-size: 1.375rem;
  font-weight: 800;
  line-height: 1;
}

/* Empty state block (dashed outline, muted copy). */
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  padding: 2.5rem 1rem;
  text-align: center;
  color: var(--text-muted);
  background: var(--surface);
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-md);
}

/* ------------------------------------------------------------
   12. File list (photos and videos of a ticket)
   ------------------------------------------------------------ */
.files {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
  gap: 0.75rem;
  padding: 0;
  margin: 0;
  list-style: none;
}

.files li {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  min-width: 0;
}

.files img,
.files video {
  display: block;
  width: 100%;
  height: 10rem;
  object-fit: cover;
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.files video { object-fit: contain; }

.files a:hover img,
.files a:hover video {
  border-color: var(--border-strong);
  box-shadow: var(--shadow-card-hover);
}

.files a {
  font-size: 0.875rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ------------------------------------------------------------
   13. Definition lists — equipment info block
   ------------------------------------------------------------ */
dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: var(--space-2) var(--space-4);
  margin: 0 0 var(--space-6);
  padding: var(--space-4) var(--space-5);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
}
dt {
  color: var(--text-secondary);
  font-size: 0.875rem;
  font-weight: 500;
}
dd {
  margin: 0;
  overflow-wrap: anywhere;
  color: var(--text);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

/* ------------------------------------------------------------
   14. Progress bar (ticket upload progress)
   ------------------------------------------------------------ */
.progress {
  width: 100%;
  height: 0.5rem;
  border-radius: 999px;
  overflow: hidden;
  accent-color: var(--accent);
}
.progress::-webkit-progress-bar {
  background: var(--border);
  border-radius: 999px;
}
.progress::-webkit-progress-value {
  background: var(--accent);
  border-radius: 999px;
}
.progress::-moz-progress-bar {
  background: var(--accent);
  border-radius: 999px;
}

/* ------------------------------------------------------------
   15. Responsive tweaks
   ------------------------------------------------------------ */
/* Narrow screens: the sidebar becomes a top bar with a menu button. */
@media screen and (max-width: 860px) {
  .shell {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto 1fr;
  }
  .sidebar {
    height: auto;
    max-height: 100dvh;
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border-right: 0;
    border-bottom: 1px solid var(--border);
  }
  .sidebar__toggle { display: inline-flex; }
  .sidebar__menu {
    display: none;
    flex-basis: 100%;
    gap: var(--space-3);
  }
  .sidebar__menu[data-open="true"] { display: flex; }
}

@media (max-width: 640px) {
  .content { padding: 1rem 0.75rem 2rem; }
  .card { padding: 1rem; }
  dl { padding: var(--space-4); }
}

@media (max-width: 480px) {
  dl {
    grid-template-columns: 1fr;
    gap: 0.15rem;
  }
  dt { margin-top: 0.5rem; }
  dt:first-child { margin-top: 0; }
  dd { margin-bottom: 0.25rem; }
  .files { grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr)); }
  .files img,
  .files video { height: 8rem; }
}

/* ------------------------------------------------------------
   16. Print
   ------------------------------------------------------------ */
@media print {
  .sidebar,
  .toolbar,
  .row-actions,
  .no-print {
    display: none !important;
  }

  .shell {
    display: block;
    min-height: 0;
  }

  .content {
    max-width: none;
    padding: 0;
  }

  body {
    background: #ffffff;
    color: #000000;
  }

  .card,
  .table-wrap,
  dl {
    box-shadow: none;
    border-color: #cbd5e1;
  }

  .badge { border-color: #94a3b8; }

  a[href]::after {
    content: "";
  }
}
```

## `app/layout.tsx`

```tsx
import type { Metadata, Viewport } from "next";
import { az } from "@/lib/i18n/az";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: az.appName, template: `%s · ${az.appName}` },
  applicationName: az.appName,
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="az">
      <body>{children}</body>
    </html>
  );
}
```

## `components/action-form.tsx`

İstifadə edir: Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Dispetçer paneli, Texnik paneli

```tsx
"use client";

import { unstable_rethrow } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/lib/forms";
import { az } from "@/lib/i18n/az";

/**
 * A form around a server action. It keeps what was typed when the action returns an error
 * (a plain <form action> would reset the fields) and shows the error or success message.
 */
export function ActionForm({
  action,
  submitLabel,
  confirm,
  className = "form",
  buttonClassName,
  resetOnSuccess = false,
  children,
}: {
  action: (previous: FormState, data: FormData) => Promise<FormState>;
  submitLabel: string;
  /** Asked before submitting, e.g. for archiving. */
  confirm?: string;
  className?: string;
  buttonClassName?: string;
  resetOnSuccess?: boolean;
  children?: React.ReactNode;
}) {
  const [state, dispatch, pending] = useActionState<FormState, FormData>(async (previous, data) => {
    try {
      return await action(previous, data);
    } catch (error) {
      unstable_rethrow(error); // redirect() and notFound() from the action
      // A lost connection: without this the error page replaces what was typed.
      console.error("Could not send the form:", error);
      return { error: az.common.failed };
    }
  }, {});
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state.ok) form.current?.reset();
  }, [resetOnSuccess, state]);

  return (
    <form
      ref={form}
      className={className}
      action={dispatch}
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      {children}
      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="success" role="status">
          {state.ok}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className={buttonClassName} disabled={pending}>
          {pending && <span className="spinner" aria-hidden="true" />}
          {pending ? az.common.pending : submitLabel}
        </button>
      </div>
    </form>
  );
}
```

## `components/nav-link.tsx`

İstifadə edir: Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Dispetçer paneli, Texnik paneli

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const current = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={current ? "page" : undefined}>
      {children}
    </Link>
  );
}
```

## `components/panel-shell.tsx`

İstifadə edir: Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Dispetçer paneli, Texnik paneli

```tsx
import Link from "next/link";
import { NavLink } from "@/components/nav-link";
import { SidebarMenu } from "@/components/sidebar-menu";
import { ADMIN_SECTIONS } from "@/lib/admin/sections";
import { signOut } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";
import { azTech } from "@/lib/i18n/az-tech";

// Only the frame of a signed-in area. Every page and action inside checks its own permission.
export async function PanelShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link href="/" className="brand">
          {az.appName}
        </Link>
        <SidebarMenu>
          <nav>
            {user.permissions.has("tickets.work") && (
              <NavLink href="/tech">{azTech.title}</NavLink>
            )}
            {ADMIN_SECTIONS.filter((s) => user.permissions.has(s.permission)).map((s) => (
              <NavLink key={s.href} href={s.href}>
                {s.label}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar__user">
            <span className="who" title={user.fullName}>
              {user.fullName}
            </span>
            <form action={signOut}>
              <button type="submit" className="secondary small">
                {az.auth.signOut}
              </button>
            </form>
          </div>
        </SidebarMenu>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}
```

## `components/sidebar-menu.tsx`

İstifadə edir: Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Dispetçer paneli, Texnik paneli

```tsx
"use client";

import { useState } from "react";
import { az } from "@/lib/i18n/az";

/** The sidebar's contents: always shown on wide screens, behind a button on narrow ones. */
export function SidebarMenu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="sidebar__toggle secondary small"
        aria-expanded={open}
        aria-controls="sidebar-menu"
        onClick={() => setOpen(!open)}
      >
        <span aria-hidden="true">☰</span>
        {az.nav.menu}
      </button>
      <div
        id="sidebar-menu"
        className="sidebar__menu"
        data-open={open}
        // The layout stays mounted on navigation, so a followed link closes the menu itself.
        onClick={(event) => {
          if ((event.target as Element).closest("a")) setOpen(false);
        }}
      >
        {children}
      </div>
    </>
  );
}
```

## `components/ticket-files.tsx`

İstifadə edir: Dispetçer paneli, Texnik paneli

```tsx
import { azTickets } from "@/lib/i18n/az-tickets";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { TICKET_BUCKET } from "@/lib/tickets/file-rules";

/** The photos and videos of a ticket, for whoever may see the ticket. */
export async function TicketFiles({ ticketId }: { ticketId: string }) {
  // Read as the user: Row Level Security returns files only of a ticket they may see.
  const supabase = await createClient();
  const { data: files, error } = await supabase
    .from("attachments")
    .select("id, path, kind")
    .eq("ticket_id", ticketId)
    .order("path");
  if (error) throw new Error("Could not read the files", { cause: error });
  if (!files.length) return <p className="muted">{azTickets.noFiles}</p>;

  // The bucket is private; these addresses work for an hour.
  const signed = await createAdminClient()
    .storage.from(TICKET_BUCKET)
    .createSignedUrls(
      files.map((f) => f.path),
      3600,
    );
  if (signed.error) throw new Error("Could not sign the files", { cause: signed.error });
  const urls = new Map(signed.data.map((s) => [s.path, s.error ? null : s.signedUrl]));

  return (
    <ul className="files">
      {files.map((file) => {
        const url = urls.get(file.path);
        return (
          <li key={file.id}>
            {!url ? (
              <span className="muted">{azTickets.fileMissing}</span>
            ) : file.kind === "video" ? (
              <>
                <video src={url} controls preload="metadata" playsInline />
                <a href={url} target="_blank" rel="noreferrer">
                  {azTickets.openVideo}
                </a>
              </>
            ) : (
              <a href={url} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived signed URL */}
                <img src={url} alt={azTickets.files} loading="lazy" decoding="async" />
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
```

## `lib/admin/sections.ts`

İstifadə edir: Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Dispetçer paneli, Texnik paneli

```ts
import { az } from "@/lib/i18n/az";
import type { Permission } from "@/lib/rbac/permissions";

/** The panel's sections; each is shown to whoever holds its permission. */
export const ADMIN_SECTIONS: readonly { href: string; label: string; permission: Permission }[] = [
  { href: "/admin/users", label: az.nav.users, permission: "users.view" },
  { href: "/admin/customers", label: az.nav.customers, permission: "customers.view" },
  { href: "/admin/equipment", label: az.nav.equipment, permission: "equipment.view" },
  { href: "/admin/qr", label: az.nav.qr, permission: "equipment.print_qr" },
  { href: "/dispatch", label: az.nav.dispatch, permission: "tickets.view" },
  { href: "/reports", label: az.nav.reports, permission: "reports.view" },
];
```

## `lib/auth/actions.ts`

İstifadə edir: Landing və login, Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Dispetçer paneli, Texnik paneli

```ts
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  // "local": this device only. The cookies are cleared even if the Auth server is unreachable.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
```

## `lib/auth/identifier.ts`

İstifadə edir: Landing və login, QR skan ediləndə açılan müraciət səhifəsi, Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar

```ts
// Supabase Auth signs users in by e-mail. Staff who log in with a phone number
// (technicians) get an internal address derived from it, so no SMS provider is needed.
export const PHONE_EMAIL_DOMAIN = "phone.qrservis.local";

/** Azerbaijani number in any common spelling to "+994XXXXXXXXX", otherwise null. */
export function normalizePhone(input: string): string | null {
  if (!/^\+?[\d\s()-]+$/.test(input.trim())) return null;
  const digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("994")) return `+${digits}`;
  if (digits.length === 10 && digits.startsWith("0")) return `+994${digits.slice(1)}`;
  if (digits.length === 9 && !digits.startsWith("0")) return `+994${digits}`;
  return null;
}

/** What the login form accepts (e-mail or phone) to the Supabase Auth e-mail. */
export function loginEmail(identifier: string): string | null {
  const value = identifier.trim();
  if (value.includes("@")) {
    const email = value.toLowerCase();
    // The internal domain is reachable only through the phone number.
    return email.endsWith(`@${PHONE_EMAIL_DOMAIN}`) ? null : email;
  }
  const phone = normalizePhone(value);
  return phone ? `${phone.slice(1)}@${PHONE_EMAIL_DOMAIN}` : null;
}
```

## `lib/auth/load-user.ts`

İstifadə edir: Landing və login, Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Admin: QR kodlar və çap, Dispetçer paneli, Texnik paneli

```ts
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Permission } from "@/lib/rbac/permissions";
import type { Database } from "@/lib/supabase/database.types";
import type { CurrentUser } from "./types";

/**
 * The active user behind the client's session, or null: no valid session, no profile,
 * deactivated or archived. Throws when that cannot be determined (network, database),
 * so an outage never looks like a logout and never grants access.
 */
export async function loadCurrentUser(
  supabase: SupabaseClient<Database>,
): Promise<CurrentUser | null> {
  // getUser asks the Auth server; the cookie alone is not trusted.
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    // 4xx: the session is missing, expired or revoked. 429 says nothing about it.
    const { status } = error;
    if (status && status >= 400 && status < 500 && status !== 429) return null;
    throw error;
  }

  const [profile, permissions] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, phone, is_active, deleted_at")
      .eq("id", data.user.id)
      .maybeSingle(),
    supabase.rpc("my_permissions"),
  ]);
  if (profile.error) throw new Error("Could not read the profile", { cause: profile.error });
  if (permissions.error) {
    throw new Error("Could not read the permissions", { cause: permissions.error });
  }
  if (!profile.data?.is_active || profile.data.deleted_at) return null;

  return {
    id: data.user.id,
    fullName: profile.data.full_name,
    phone: profile.data.phone,
    permissions: new Set(permissions.data as Permission[]),
  };
}
```

## `lib/auth/session.ts`

İstifadə edir: Landing və login, Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Admin: QR kodlar və çap, Dispetçer paneli, Texnik paneli

```ts
import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { Permission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";
import { loadCurrentUser } from "./load-user";
import type { CurrentUser } from "./types";

/** Read once per request; nothing is kept between requests. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  return loadCurrentUser(await createClient());
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requirePermission(permission: Permission): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.permissions.has(permission)) notFound();
  return user;
}
```

## `lib/auth/types.ts`

İstifadə edir: Landing və login, QR skan ediləndə açılan müraciət səhifəsi, Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Admin: QR kodlar və çap, Dispetçer paneli, Texnik paneli

```ts
import type { Permission } from "@/lib/rbac/permissions";

export interface CurrentUser {
  id: string;
  fullName: string;
  phone: string | null;
  /** Read from the database on every request. */
  permissions: ReadonlySet<Permission>;
}
```

## `lib/env.ts`

İstifadə edir: Landing və login, QR skan ediləndə açılan müraciət səhifəsi, Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Admin: QR kodlar və çap, Dispetçer paneli, Texnik paneli

```ts
// NEXT_PUBLIC_* must be referenced literally so Next.js can inline them.
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export const supabaseUrl = () =>
  required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);

export const supabasePublishableKey = () =>
  required(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );

export const supabaseServiceRoleKey = () =>
  required("SUPABASE_SERVICE_ROLE_KEY", process.env.SUPABASE_SERVICE_ROLE_KEY);

/** Public address of the site, printed into QR codes. Undefined until it is set. */
export const appUrl = () => process.env.APP_URL || undefined;
```

## `lib/forms.ts`

İstifadə edir: QR skan ediləndə açılan müraciət səhifəsi, Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Dispetçer paneli, Texnik paneli

```ts
/** What every form action returns. A successful create usually redirects instead. */
export interface FormState {
  error?: string;
  ok?: string;
}

/** A trimmed text field; "" when it is missing. */
export function field(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
```

## `lib/i18n/az-tech.ts`

İstifadə edir: Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Dispetçer paneli, Texnik paneli

```ts
// Text of the technician pages.
export const azTech = {
  title: "Sifarişlərim",
  open: "Açıq sifarişlər",
  noOpen: "Açıq sifarişiniz yoxdur.",
  finished: "Son bağlanan və ləğv edilən sifarişlər",
  map: "Xəritədə aç",
  storePhone: "Mağaza telefonu",
  part: "Hansı hissə gözlənilir",
  awaitingConfirmation: "İş bitib. Dispetçerin təsdiqi gözlənilir.",
} as const;
```

## `lib/i18n/az-tickets.ts`

İstifadə edir: QR skan ediləndə açılan müraciət səhifəsi, Dispetçer paneli, Texnik paneli

```ts
// Text shared by every page that shows tickets.
import type { FaultType, TicketAction, TicketStatus } from "@/lib/tickets/status";

const statuses: Record<TicketStatus, string> = {
  new: "Yeni",
  accepted: "Qəbul edildi",
  assigned: "Texnik təyin edildi",
  on_the_way: "Yolda",
  in_repair: "Təmirdə",
  waiting_parts: "Hissə gözləyir",
  awaiting_confirmation: "Təsdiq gözləyir",
  closed: "Bağlandı",
  cancelled: "Ləğv edildi",
};

const faults: Record<FaultType, string> = {
  not_cooling: "Soyutmur",
  compressor: "Kompressor işləmir",
  lighting: "İşıqlandırma işləmir",
  door: "Qapı problemi",
  leaking: "Su axıdır",
  other: "Digər",
};

/** Button labels. */
const actions: Record<TicketAction, string> = {
  accept: "Qəbul et",
  assign: "Texnik təyin et",
  depart: "Yola çıxdım",
  start_repair: "Təmirə başladım",
  wait_parts: "Hissə gözləyirəm",
  resume: "Təmirə davam edirəm",
  finish: "İşi bitirdim",
  close: "Sifarişi bağla",
  cancel: "Sifarişi ləğv et",
  note: "Qeyd əlavə et",
};

export const azTickets = {
  statuses,
  faults,
  actions,
  number: "№",
  status: "Status",
  fault: "Nasazlıq",
  description: "Təsvir",
  contactPhone: "Əlaqə telefonu",
  store: "Mağaza",
  address: "Ünvan",
  equipment: "Soyuducu",
  technician: "Texnik",
  workDone: "Görülən iş",
  reason: "Ləğv səbəbi",
  note: "Qeyd",
  openedAt: "Açılıb",
  files: "Foto və video",
  openVideo: "Videonu aç",
  noFiles: "Fayl əlavə edilməyib.",
  fileMissing: "Fayl yüklənməyib.",
  errors: {
    stale: "Sifariş artıq dəyişib. Səhifəni yeniləyib yenidən cəhd edin.",
    notAllowedNow: "Sifarişin indiki statusunda bu əməliyyat mümkün deyil.",
    technicianRequired: "Texniki seçin.",
    sameTechnician: "Sifariş artıq bu texnikə təyin edilib.",
    technicianUnavailable: "Bu texnikə sifariş vermək olmur (deaktivdir və ya texnik deyil).",
    tooLong: "Mətn çox uzundur.",
    required: {
      work_done: "Görülən işi yazın.",
      reason: "Ləğv səbəbini yazın.",
      note: "Qeydi yazın.",
    },
  },
} as const;

const dateTime = new Intl.DateTimeFormat("az-AZ", {
  timeZone: "Asia/Baku",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** A database timestamp in the company's time zone. */
export const formatDateTime = (value: string) => dateTime.format(new Date(value));
```

## `lib/i18n/az.ts`

İstifadə edir: Landing və login, QR skan ediləndə açılan müraciət səhifəsi, Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Admin: QR kodlar və çap, Dispetçer paneli, Texnik paneli

```ts
// User-facing text (Russian is added in the full version). Shared text is here; each
// admin section has its own az-<section>.ts next to this file.
export const az = {
  appName: "QR Servis",
  home: {
    intro: "Soyuducu servis müraciətlərinin idarə sistemi.",
    login: "Daxil ol",
  },
  auth: {
    title: "Daxil ol",
    identifier: "Telefon və ya e-poçt",
    password: "Parol",
    submit: "Daxil ol",
    pending: "Yoxlanılır…",
    invalid: "Telefon, e-poçt və ya parol yanlışdır.",
    inactive: "Hesabınız deaktiv edilib. Adminlə əlaqə saxlayın.",
    unavailable: "Daxil olmaq mümkün olmadı. Bir az sonra yenidən cəhd edin.",
    signOut: "Çıxış",
  },
  error: {
    title: "Xəta baş verdi",
    retry: "Yenidən cəhd et",
  },
  common: {
    add: "Əlavə et",
    save: "Yadda saxla",
    saved: "Yadda saxlanıldı.",
    pending: "Gözləyin…",
    edit: "Redaktə et",
    back: "Geri",
    search: "Axtar",
    clear: "Təmizlə",
    archive: "Arxivə göndər",
    restore: "Arxivdən qaytar",
    archived: "Arxivdə",
    showArchived: "Arxivi göstər",
    showCurrent: "Aktivləri göstər",
    empty: "Heç nə tapılmadı.",
    optional: "(məcburi deyil)",
    actions: "Əməliyyatlar",
    failed: "Əməliyyat alınmadı. Yenidən cəhd edin.",
    denied: "Bu əməliyyata icazəniz yoxdur.",
    invalidPhone: "Telefon nömrəsi yanlışdır. Nümunə: +994 50 123 45 67.",
  },
  nav: {
    users: "İstifadəçilər",
    customers: "Mağazalar",
    equipment: "Soyuducular",
    qr: "QR çapı",
    dispatch: "Dispetçer",
    reports: "Hesabatlar",
    menu: "Menyu",
  },
  publicPage: {
    title: "Servis müraciəti",
    equipment: "Soyuducu",
    model: "Model",
    store: "Mağaza",
  },
  sections: {
    admin: "Admin paneli",
    dispatch: "Dispetçer paneli",
    tech: "Texnik səhifəsi",
    reports: "Hesabatlar",
    comingSoon: "Bu bölmə növbəti mərhələdə hazırlanacaq.",
  },
} as const;
```

## `lib/rbac/permissions.ts`

İstifadə edir: Landing və login, QR skan ediləndə açılan müraciət səhifəsi, Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Admin: QR kodlar və çap, Dispetçer paneli, Texnik paneli

```ts
// Permission names and the default set of each role. The database
// (supabase/migrations) is what enforces them; tests/rbac checks that it matches this file.
// Code must check permissions, never role names.

export const PERMISSIONS = [
  "tickets.view",
  "tickets.accept",
  "tickets.assign",
  "tickets.cancel",
  "tickets.close",
  "tickets.note",
  // Marks a technician: can be assigned a ticket and works only on their own tickets.
  "tickets.work",
  "users.view",
  "users.create",
  "users.edit",
  "users.delete",
  // Create or change admin accounts.
  "users.manage_admins",
  "customers.view",
  "customers.create",
  "customers.edit",
  "customers.delete",
  "equipment.view",
  "equipment.create",
  "equipment.edit",
  "equipment.delete",
  "equipment.print_qr",
  "reports.view",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_KEYS = ["super_admin", "admin", "dispatcher", "technician"] as const;

export type RoleKey = (typeof ROLE_KEYS)[number];

export const ROLE_PERMISSIONS: Record<RoleKey, readonly Permission[]> = {
  super_admin: PERMISSIONS.filter((p) => p !== "tickets.work"),
  admin: PERMISSIONS.filter((p) => p !== "tickets.work" && p !== "users.manage_admins"),
  dispatcher: [
    "tickets.view",
    "tickets.accept",
    "tickets.assign",
    "tickets.cancel",
    "tickets.close",
    "tickets.note",
    "customers.view",
    "equipment.view",
  ],
  technician: ["tickets.work"],
};
```

## `lib/supabase/admin.ts`

İstifadə edir: QR skan ediləndə açılan müraciət səhifəsi, Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Dispetçer paneli, Texnik paneli

```ts
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseServiceRoleKey, supabaseUrl } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * service_role client: bypasses Row Level Security. Server only, and only after the
 * caller's permission has been checked (or for the public request page).
 */
export function createAdminClient() {
  return createClient<Database>(supabaseUrl(), supabaseServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
```

## `lib/supabase/cookies.ts`

İstifadə edir: Landing və login, Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Admin: QR kodlar və çap, Dispetçer paneli, Texnik paneli

```ts
// The session is used only on the server, so scripts in the browser never need the cookie.
export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
};
```

## `lib/supabase/select-all.ts`

İstifadə edir: Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Admin: QR kodlar və çap, Dispetçer paneli

```ts
// The API returns at most 1000 rows (max_rows), silently. Lists read in pages instead.
const PAGE = 500;

/**
 * All rows of a query. Order it by something unique so pages do not overlap:
 *   selectAll((from, to) => db.from("customers").select("*").order("name").order("id").range(from, to))
 */
export async function selectAll<Row>(
  page: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: unknown }>,
): Promise<Row[]> {
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error || !data) throw new Error("Could not read the list", { cause: error });
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}
```

## `lib/supabase/server.ts`

İstifadə edir: Landing və login, Admin: istifadəçilər, mağazalar, soyuducular, hesabatlar, Admin: QR kodlar və çap, Dispetçer paneli, Texnik paneli

```ts
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";
import { sessionCookieOptions } from "./cookies";
import type { Database } from "./database.types";

/** Client acting as the signed-in user: Row Level Security applies. Create one per request. */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient<Database>(supabaseUrl(), supabasePublishableKey(), {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot write cookies; proxy.ts refreshes the session.
        }
      },
    },
  });
}
```

## `lib/tickets/actions.ts`

İstifadə edir: Dispetçer paneli, Texnik paneli

```ts
"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { field, type FormState } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { performTicketAction } from "./perform";
import { isTicketAction, type TicketAction, type TicketState } from "./status";

/**
 * The form action of every ticket button, for ActionForm:
 *   ticketAction.bind(null, ticket.id, "cancel", { status, technicianId })
 * Form fields: "technician_id" for assign; "text" for work done, reason or note.
 */
export async function ticketAction(
  ticketId: string,
  action: TicketAction,
  seen: TicketState,
  _previous: FormState,
  data: FormData,
): Promise<FormState> {
  const user = await requireUser();
  if (!isTicketAction(action) || typeof seen !== "object" || !seen) {
    return { error: az.common.failed };
  }

  const result = await performTicketAction(user, ticketId, action, seen, {
    technicianId: field(data, "technician_id"),
    text: field(data, "text"),
  });

  // Not after a refusal: a re-render would replace the form together with its message,
  // which already asks to reload.
  if (result.ok) {
    revalidatePath("/dispatch", "layout");
    revalidatePath("/tech", "layout");
  }
  return result;
}
```

## `lib/tickets/file-rules.ts`

İstifadə edir: QR skan ediləndə açılan müraciət səhifəsi, Dispetçer paneli, Texnik paneli

```ts
// What may be attached to a ticket. Used in the browser and on the server; the bucket
// (supabase/migrations) enforces the types and the largest size again.
import type { Database } from "@/lib/supabase/database.types";

export type AttachmentKind = Database["public"]["Enums"]["attachment_kind"];

export const TICKET_BUCKET = "ticket-files";
export const MAX_FILES = 5;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export const FILE_TYPES: Readonly<Record<string, { kind: AttachmentKind; extension: string }>> = {
  "image/jpeg": { kind: "photo", extension: "jpg" },
  "image/png": { kind: "photo", extension: "png" },
  "image/webp": { kind: "photo", extension: "webp" },
  "video/mp4": { kind: "video", extension: "mp4" },
  "video/quicktime": { kind: "video", extension: "mov" },
  "video/webm": { kind: "video", extension: "webm" },
};

export interface FileInfo {
  type: string;
  size: number;
}

/** The kind and extension of an allowed file, or null for a wrong type or size. */
export function checkFile({ type, size }: FileInfo) {
  if (!Object.hasOwn(FILE_TYPES, type)) return null;
  const rule = FILE_TYPES[type];
  const limit = rule.kind === "photo" ? MAX_PHOTO_BYTES : MAX_VIDEO_BYTES;
  return Number.isInteger(size) && size > 0 && size <= limit ? rule : null;
}
```

## `lib/tickets/perform.ts`

İstifadə edir: QR skan ediləndə açılan müraciət səhifəsi, Dispetçer paneli, Texnik paneli

```ts
import "server-only";
import type { CurrentUser } from "@/lib/auth/types";
import { isUuid, type FormState } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { azTickets } from "@/lib/i18n/az-tickets";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  canPerform,
  eventOf,
  mayAct,
  TICKET_ACTIONS,
  type TicketAction,
  type TicketState,
} from "./status";

export const MAX_TEXT = 2000;

export interface ActionData {
  /** For "assign". */
  technicianId?: string;
  /** Work done, cancel reason or note. */
  text?: string;
}

const text = azTickets.errors;

function failed(cause: unknown): FormState {
  console.error("Ticket action failed:", cause);
  return { error: az.common.failed };
}

/**
 * Checks and applies one action on a ticket. `seen` is the ticket as the person saw it:
 * if it has changed since, nothing happens.
 */
export async function performTicketAction(
  actor: CurrentUser,
  ticketId: string,
  action: TicketAction,
  seen: TicketState,
  data: ActionData = {},
): Promise<FormState> {
  if (!isUuid(ticketId)) return { error: az.common.failed };

  const db = createAdminClient();
  const { data: row, error } = await db
    .from("tickets")
    .select("status, technician_id")
    .eq("id", ticketId)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) return failed(error);

  const ticket = row && { status: row.status, technicianId: row.technician_id };
  // One answer for a missing ticket and someone else's.
  if (!ticket || !mayAct(action, ticket, actor)) return { error: az.common.denied };
  if (ticket.status !== seen.status || ticket.technicianId !== seen.technicianId) {
    return { error: text.stale };
  }
  if (!canPerform(action, ticket, actor)) return { error: text.notAllowedNow };

  const rule = TICKET_ACTIONS[action];
  const requires = "requires" in rule ? rule.requires : undefined;
  const entered = data.text?.trim() || undefined;
  const technicianId = requires === "technician" ? data.technicianId : undefined;

  if (entered && entered.length > MAX_TEXT) return { error: text.tooLong };
  if (requires === "technician") {
    if (!technicianId || !isUuid(technicianId)) return { error: text.technicianRequired };
    if (technicianId === ticket.technicianId) return { error: text.sameTechnician };
  } else if (requires && !entered) {
    return { error: text.required[requires] };
  }

  const changed = await db.rpc("change_ticket", {
    p_ticket_id: ticketId,
    p_actor_id: actor.id,
    p_event: eventOf(action),
    p_expected_status: ticket.status,
    p_expected_technician: ticket.technicianId ?? undefined,
    p_new_status: rule.to ?? undefined,
    p_technician_id: technicianId,
    p_work_done: requires === "work_done" ? entered : undefined,
    p_note: entered,
  });
  if (changed.error) {
    // check_violation: change_ticket refused the technician.
    if (changed.error.code === "23514") return { error: text.technicianUnavailable };
    return failed(changed.error);
  }
  if (!changed.data) return { error: text.stale };
  return { ok: az.common.saved };
}
```

## `lib/tickets/status.ts`

İstifadə edir: QR skan ediləndə açılan müraciət səhifəsi, Dispetçer paneli, Texnik paneli

```ts
// The status rules of a ticket (docs/MVP.md section 4). This is the only place they are
// written: pages ask it what to show, the server asks it what to allow.
import type { Permission } from "@/lib/rbac/permissions";
import type { Database } from "@/lib/supabase/database.types";

export type TicketStatus = Database["public"]["Enums"]["ticket_status"];
export type FaultType = Database["public"]["Enums"]["fault_type"];

export const TICKET_STATUSES = [
  "new",
  "accepted",
  "assigned",
  "on_the_way",
  "in_repair",
  "waiting_parts",
  "awaiting_confirmation",
  "closed",
  "cancelled",
] as const satisfies readonly TicketStatus[];

export const FAULT_TYPES = [
  "not_cooling",
  "compressor",
  "lighting",
  "door",
  "leaking",
  "other",
] as const satisfies readonly FaultType[];

export const OPEN_STATUSES: readonly TicketStatus[] = TICKET_STATUSES.filter(
  (s) => s !== "closed" && s !== "cancelled",
);

/** The technician has work to do; another one can still be put on the ticket. */
export const REASSIGNABLE_STATUSES: readonly TicketStatus[] = [
  "assigned",
  "on_the_way",
  "in_repair",
  "waiting_parts",
];

/** What the person has to enter with the action. A note is optional everywhere else. */
export type ActionInput = "technician" | "work_done" | "reason" | "note";

interface ActionRule {
  from: readonly TicketStatus[];
  /** Null: the status stays. */
  to: TicketStatus | null;
  permission: Permission;
  /** Only the technician the ticket is assigned to. */
  ownOnly?: boolean;
  requires?: ActionInput;
}

export const TICKET_ACTIONS = {
  accept: { from: ["new"], to: "accepted", permission: "tickets.accept" },
  // Also changes the technician; the ticket then starts again from "assigned".
  assign: {
    from: ["accepted", ...REASSIGNABLE_STATUSES],
    to: "assigned",
    permission: "tickets.assign",
    requires: "technician",
  },
  depart: { from: ["assigned"], to: "on_the_way", permission: "tickets.work", ownOnly: true },
  start_repair: {
    from: ["on_the_way"],
    to: "in_repair",
    permission: "tickets.work",
    ownOnly: true,
  },
  wait_parts: {
    from: ["in_repair"],
    to: "waiting_parts",
    permission: "tickets.work",
    ownOnly: true,
  },
  resume: { from: ["waiting_parts"], to: "in_repair", permission: "tickets.work", ownOnly: true },
  finish: {
    from: ["in_repair"],
    to: "awaiting_confirmation",
    permission: "tickets.work",
    ownOnly: true,
    requires: "work_done",
  },
  close: { from: ["awaiting_confirmation"], to: "closed", permission: "tickets.close" },
  cancel: { from: OPEN_STATUSES, to: "cancelled", permission: "tickets.cancel", requires: "reason" },
  note: { from: TICKET_STATUSES, to: null, permission: "tickets.note", requires: "note" },
} as const satisfies Record<string, ActionRule>;

export type TicketAction = keyof typeof TICKET_ACTIONS;

// A server action can receive anything: hasOwn alone would accept ["close"].
export const isTicketAction = (value: unknown): value is TicketAction =>
  typeof value === "string" && Object.hasOwn(TICKET_ACTIONS, value);

export interface TicketState {
  status: TicketStatus;
  technicianId: string | null;
}

interface Actor {
  id: string;
  permissions: ReadonlySet<Permission>;
}

/** Whether the person may ever do this to this ticket, whatever its status. */
export function mayAct(action: TicketAction, ticket: TicketState, actor: Actor): boolean {
  const rule: ActionRule = TICKET_ACTIONS[action];
  return actor.permissions.has(rule.permission) && (!rule.ownOnly || ticket.technicianId === actor.id);
}

export function canPerform(action: TicketAction, ticket: TicketState, actor: Actor): boolean {
  const rule: ActionRule = TICKET_ACTIONS[action];
  return mayAct(action, ticket, actor) && rule.from.includes(ticket.status);
}

/** The actions to offer on a ticket, in the order of TICKET_ACTIONS. */
export function availableActions(ticket: TicketState, actor: Actor): TicketAction[] {
  return (Object.keys(TICKET_ACTIONS) as TicketAction[]).filter((action) =>
    canPerform(action, ticket, actor),
  );
}

/** The history event of an action. The names are the unified ones of MVP section 7. */
export function eventOf(action: TicketAction): string {
  if (action === "assign") return "ticket.assigned";
  if (action === "close") return "ticket.closed";
  if (action === "note") return "ticket.note";
  return "ticket.status_changed";
}
```

## `proxy.ts`

```ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";
import { sessionCookieOptions } from "@/lib/supabase/cookies";

// Keeps the Supabase session cookie fresh, because Server Components cannot write cookies.
// This is NOT the authorization layer: pages and actions check with lib/auth/session.ts.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl(), supabasePublishableKey(), {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        // On the request, so this render sees the new session; on the response, for the browser.
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // Cache headers: a response that carries a session must not be cached and shared.
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      },
    },
  });

  // Refreshes the session if the access token has expired.
  await supabase.auth.getClaims();

  return response;
}

export const config = {
  // Not for static files, nor for the public request page /s/<qr_token>.
  matcher: [
    "/((?!_next/static|_next/image|s/|.*\\.(?:ico|png|jpg|jpeg|gif|svg|webp|css|js|map|txt|xml|webmanifest|woff2?)$).*)",
  ],
};
```

## `tests/unit/auth-pages.test.ts`

```ts
// Fails if a section page loses its guard or gets the wrong permission.
import { AuthSessionMissingError } from "@supabase/supabase-js";
import { describe, expect, test, vi } from "vitest";
import AdminPage from "@/app/admin/page";
import DispatchTicketPage from "@/app/dispatch/[id]/page";
import DispatchPage from "@/app/dispatch/page";
import ReportsPage from "@/app/reports/page";
import TechTicketPage from "@/app/tech/[id]/page";
import TechPage from "@/app/tech/page";
import { ROLE_KEYS, ROLE_PERMISSIONS, type RoleKey } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/tickets/technicians", () => ({ listAssignableTechnicians: async () => [] }));

/** Accepts any chain of filters and resolves to the given rows. */
function query(data: unknown) {
  const result = { data, error: null };
  const builder: object = new Proxy(
    {},
    {
      get: (_target, name) => {
        if (name === "then") return (resolve: (value: unknown) => void) => resolve(result);
        if (name === "maybeSingle") return async () => result;
        return () => builder;
      },
    },
  );
  return builder;
}

/** A session of the given role, or no session. */
function signedInAs(role: RoleKey | null) {
  const row = { full_name: "Test User", phone: null, is_active: true, deleted_at: null };
  vi.mocked(createClient).mockResolvedValue({
    auth: {
      getUser: async () =>
        role
          ? { data: { user: { id: "user-1" } }, error: null }
          : { data: { user: null }, error: new AuthSessionMissingError() },
    },
    // The profile of the session; every list a page reads is empty.
    from: (table: string) => (table === "profiles" ? query(row) : query([])),
    rpc: async () => ({ data: role ? ROLE_PERMISSIONS[role] : [], error: null }),
  } as never);
}

const PAGES: [string, () => Promise<unknown>, RoleKey[]][] = [
  ["/admin", AdminPage, ["super_admin", "admin"]],
  [
    "/dispatch",
    () => DispatchPage({ searchParams: Promise.resolve({}) }),
    ["super_admin", "admin", "dispatcher"],
  ],
  ["/tech", TechPage, ["technician"]],
  ["/reports", ReportsPage, ["super_admin", "admin"]],
];

describe.each(PAGES)("%s", (_path, page, allowed) => {
  test("sends an anonymous visitor to /login", async () => {
    signedInAs(null);
    await expect(page()).rejects.toMatchObject({
      digest: expect.stringContaining("NEXT_REDIRECT;replace;/login;"),
    });
  });

  test.each(ROLE_KEYS)("%s", async (role) => {
    signedInAs(role);
    if (allowed.includes(role)) await expect(page()).resolves.toBeTruthy();
    else await expect(page()).rejects.toMatchObject({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
  });
});

// The ticket pages read by id; the guard must come before that.
describe.each([
  ["/dispatch/[id]", DispatchTicketPage, "super_admin" as const, "technician" as const],
  ["/tech/[id]", TechTicketPage, "technician" as const, "dispatcher" as const],
])("%s", (_path, page, allowed, refused) => {
  const open = () => page({ params: Promise.resolve({ id: "not-an-id" }) });

  test("sends an anonymous visitor to /login", async () => {
    signedInAs(null);
    await expect(open()).rejects.toMatchObject({
      digest: expect.stringContaining("NEXT_REDIRECT;replace;/login;"),
    });
  });

  test.each([allowed, refused])("%s gets 404 for a bad id", async (role) => {
    signedInAs(role);
    await expect(open()).rejects.toMatchObject({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
  });
});
```

## `tests/unit/auth-proxy.test.ts`

```ts
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { describe, expect, test } from "vitest";
import { config } from "@/proxy";

const runsOn = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url });

describe("proxy matcher", () => {
  test.each(["/", "/login", "/admin", "/admin/users", "/dispatch", "/tech", "/reports", "/settings"])(
    "runs on %s",
    (url) => expect(runsOn(url)).toBe(true),
  );

  test.each(["/s/0123456789abcdef", "/_next/static/chunks/app.js", "/_next/image", "/favicon.ico", "/logo.png"])(
    "skips %s",
    (url) => expect(runsOn(url)).toBe(false),
  );
});
```

## `tests/unit/identifier.test.ts`

```ts
import { describe, expect, test } from "vitest";
import { loginEmail, normalizePhone } from "@/lib/auth/identifier";

describe("normalizePhone", () => {
  test.each(["+994501234567", "994 50 123 45 67", "050-123-45-67", "(050) 123 45 67", "501234567"])(
    "%s",
    (input) => expect(normalizePhone(input)).toBe("+994501234567"),
  );

  test.each(["", "12345", "05012345678", "abc0501234567", "+1 202 555 0100"])("rejects %j", (input) =>
    expect(normalizePhone(input)).toBeNull(),
  );
});

describe("loginEmail", () => {
  test("lowercases e-mail addresses", () => {
    expect(loginEmail(" Admin@Example.com ")).toBe("admin@example.com");
  });

  test("maps a phone number to its internal address", () => {
    expect(loginEmail("050 123 45 67")).toBe("994501234567@phone.qrservis.local");
  });

  test("rejects the internal domain and nonsense", () => {
    expect(loginEmail("994501234567@phone.qrservis.local")).toBeNull();
    expect(loginEmail("hello")).toBeNull();
  });
});
```

## `tests/unit/smoke.test.ts`

```ts
import { expect, test } from "vitest";
import { az } from "@/lib/i18n/az";

test("test setup resolves project imports", () => {
  expect(az.appName).toBeTruthy();
});
```

## `tests/unit/ticket-status.test.ts`

```ts
// The status rules of docs/MVP.md section 4, written out independently of lib/tickets.
import { describe, expect, test } from "vitest";
import { ROLE_PERMISSIONS, type RoleKey } from "@/lib/rbac/permissions";
import {
  availableActions,
  canPerform,
  eventOf,
  isTicketAction,
  TICKET_ACTIONS,
  TICKET_STATUSES,
  type TicketAction,
  type TicketStatus,
} from "@/lib/tickets/status";

const actor = (role: RoleKey, id = "me") => ({ id, permissions: new Set(ROLE_PERMISSIONS[role]) });
const dispatcher = actor("dispatcher");
const technician = actor("technician");

const DISPATCHER: Record<TicketStatus, TicketAction[]> = {
  new: ["accept", "cancel", "note"],
  accepted: ["assign", "cancel", "note"],
  assigned: ["assign", "cancel", "note"],
  on_the_way: ["assign", "cancel", "note"],
  in_repair: ["assign", "cancel", "note"],
  waiting_parts: ["assign", "cancel", "note"],
  awaiting_confirmation: ["close", "cancel", "note"],
  closed: ["note"],
  cancelled: ["note"],
};

const OWN_TECHNICIAN: Record<TicketStatus, TicketAction[]> = {
  new: [],
  accepted: [],
  assigned: ["depart"],
  on_the_way: ["start_repair"],
  in_repair: ["wait_parts", "finish"],
  waiting_parts: ["resume"],
  awaiting_confirmation: [],
  closed: [],
  cancelled: [],
};

describe.each(TICKET_STATUSES)("a ticket that is %s", (status) => {
  const ticket = { status, technicianId: "me" };

  test("offers the dispatcher exactly these actions", () => {
    expect(availableActions(ticket, dispatcher)).toEqual(DISPATCHER[status]);
  });

  test("offers its technician exactly these actions", () => {
    expect(availableActions(ticket, technician)).toEqual(OWN_TECHNICIAN[status]);
  });

  test("offers another technician nothing", () => {
    expect(availableActions(ticket, actor("technician", "other"))).toEqual([]);
  });
});

test("each action leads to its status", () => {
  expect(Object.fromEntries(Object.entries(TICKET_ACTIONS).map(([a, r]) => [a, r.to]))).toEqual({
    accept: "accepted",
    assign: "assigned",
    depart: "on_the_way",
    start_repair: "in_repair",
    wait_parts: "waiting_parts",
    resume: "in_repair",
    finish: "awaiting_confirmation",
    close: "closed",
    cancel: "cancelled",
    note: null,
  });
});

test("finishing needs the work done, cancelling a reason", () => {
  expect(TICKET_ACTIONS.finish.requires).toBe("work_done");
  expect(TICKET_ACTIONS.cancel.requires).toBe("reason");
});

test("the permission decides, not the role", () => {
  const only = { id: "me", permissions: new Set(["tickets.close"] as const) };
  const ticket = { status: "awaiting_confirmation" as const, technicianId: "other" };
  expect(availableActions(ticket, only)).toEqual(["close"]);
  expect(canPerform("cancel", ticket, only)).toBe(false);
});

test("history events use the unified names", () => {
  expect(eventOf("assign")).toBe("ticket.assigned");
  expect(eventOf("close")).toBe("ticket.closed");
  expect(eventOf("cancel")).toBe("ticket.status_changed");
  expect(eventOf("note")).toBe("ticket.note");
});

test("unknown action names are refused", () => {
  expect(isTicketAction("toString")).toBe(false);
  expect(isTicketAction("delete")).toBe(false);
  expect(isTicketAction(["close"])).toBe(false);
  expect(isTicketAction("close")).toBe(true);
});
```
