# QR skan ediləndə açılan müraciət səhifəsi

## İstinadlar (kod burada təkrarlanmır)

Bu fayldakı kodun birbaşa və ya dolayı istifadə etdiyi, başqa faylda yerləşən kod:

- [01-ortaq.md](01-ortaq.md): `lib/auth/identifier.ts`, `lib/auth/types.ts`, `lib/env.ts`, `lib/forms.ts`, `lib/i18n/az-tickets.ts`, `lib/i18n/az.ts`, `lib/rbac/permissions.ts`, `lib/supabase/admin.ts`, `lib/tickets/file-rules.ts`, `lib/tickets/perform.ts`, `lib/tickets/status.ts`
- [08-verilenler-bazasi.md](08-verilenler-bazasi.md): `lib/supabase/database.types.ts`

## `app/s/[token]/actions.ts`

```ts
"use server";

// The public form: no login, so everything that arrives here is untrusted and limited.
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { normalizePhone } from "@/lib/auth/identifier";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  createTicket,
  type CreateTicketError,
  type CreateTicketResult,
  type NewTicket,
} from "@/lib/tickets/create";
import { checkFile, MAX_FILES, type FileInfo } from "@/lib/tickets/file-rules";
import { MAX_TEXT } from "@/lib/tickets/perform";
import { FAULT_TYPES } from "@/lib/tickets/status";
import { isQrToken } from "../qr-token";

export type RequestError = CreateTicketError | "rate_limit" | "failed";
export type RequestResult =
  | Extract<CreateTicketResult, { ok: true }>
  | { ok: false; error: RequestError };

const HOUR = 3600;
const MAX_PER_IP = 20;
const MAX_PER_FRIDGE = 5;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isFile = (value: unknown): value is FileInfo =>
  isRecord(value) &&
  typeof value.type === "string" &&
  typeof value.size === "number" &&
  checkFile({ type: value.type, size: value.size }) !== null;

/** The request with only the expected fields, or what is wrong with it. */
function parse(input: unknown): NewTicket | RequestError {
  if (!isRecord(input)) return "failed";
  const { qrToken, faultType, description, contactPhone, files } = input;
  if (typeof qrToken !== "string" || !isQrToken(qrToken)) return "not_found";
  if (typeof faultType !== "string" || !(FAULT_TYPES as readonly string[]).includes(faultType)) {
    return "fault_type";
  }
  if (typeof contactPhone !== "string" || !normalizePhone(contactPhone)) return "phone";
  if (typeof description !== "string" || description.trim().length > MAX_TEXT) {
    return "description";
  }
  if (!Array.isArray(files) || files.length > MAX_FILES || !files.every(isFile)) return "files";
  return {
    qrToken,
    faultType,
    contactPhone,
    description,
    files: files.map(({ type, size }) => ({ type, size })),
  };
}

/** Counts this attempt against the sender's address and the fridge. */
async function withinLimits(qrToken: string): Promise<boolean> {
  // Vercel sets the header; the first entry is the client. Only a hash of it is stored.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const db = createAdminClient();
  const limits = [
    [`request:ip:${createHash("sha256").update(ip).digest("hex")}`, MAX_PER_IP],
    [`request:qr:${qrToken}`, MAX_PER_FRIDGE],
  ] as const;
  // In this order: a blocked address does not use up the fridge's attempts.
  for (const [key, max] of limits) {
    const { data, error } = await db.rpc("take_rate_limit", {
      limit_key: key,
      max_hits: max,
      window_seconds: HOUR,
    });
    if (error) throw new Error("Could not check the rate limit", { cause: error });
    if (!data) return false;
  }
  return true;
}

export async function submitRequest(input: unknown): Promise<RequestResult> {
  const request = parse(input);
  if (typeof request === "string") return { ok: false, error: request };
  try {
    if (!(await withinLimits(request.qrToken))) return { ok: false, error: "rate_limit" };
    return await createTicket(request);
  } catch (error) {
    console.error("Public request failed:", error);
    return { ok: false, error: "failed" };
  }
}
```

## `app/s/[token]/not-found.tsx`

```tsx
import { az } from "@/lib/i18n/az";
import { azRequest } from "@/lib/i18n/az-request";
import styles from "../request.module.css";

// A scanned sticker of an archived or unknown fridge.
export default function NotFound() {
  return (
    <main className={`page ${styles.page}`}>
      <h1>{az.publicPage.title}</h1>
      <p>{azRequest.errors.not_found}</p>
    </main>
  );
}
```

## `app/s/[token]/page.tsx`

```tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { az } from "@/lib/i18n/az";
import { azRequest } from "@/lib/i18n/az-request";
import { createAdminClient } from "@/lib/supabase/admin";
import { MAX_TEXT } from "@/lib/tickets/perform";
import { OPEN_STATUSES } from "@/lib/tickets/status";
import { isQrToken } from "../qr-token";
import styles from "../request.module.css";
import { RequestForm } from "./request-form";

// The page behind the printed QR code. No login: it reads with service_role and may show
// only the equipment code, model and store name, and whether a request is already open.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: az.publicPage.title, robots: { index: false } };

export default async function PublicEquipmentPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!isQrToken(token)) notFound();

  const db = createAdminClient();
  const { data, error } = await db
    .from("equipment")
    .select("code, model, customers!inner(name)")
    .eq("qr_token", token)
    .is("deleted_at", null)
    .is("customers.deleted_at", null)
    .maybeSingle();
  if (error) throw new Error("Could not read the equipment", { cause: error });
  if (!data) notFound();

  // A count only: nothing about the ticket itself is read.
  const open = await db
    .from("tickets")
    .select("equipment!inner(qr_token)", { count: "exact", head: true })
    .eq("equipment.qr_token", token)
    .in("status", OPEN_STATUSES)
    .is("deleted_at", null);
  if (open.error) throw new Error("Could not read the tickets", { cause: open.error });

  return (
    <main className={`page ${styles.page}`}>
      <h1>{az.publicPage.title}</h1>
      <dl className={styles.equipment}>
        <dt>{az.publicPage.equipment}</dt>
        <dd>{data.code}</dd>
        {data.model && (
          <>
            <dt>{az.publicPage.model}</dt>
            <dd>{data.model}</dd>
          </>
        )}
        <dt>{az.publicPage.store}</dt>
        <dd>{data.customers.name}</dd>
      </dl>
      {open.count ? (
        <p className={styles.notice} role="status">
          {azRequest.errors.already_open}
        </p>
      ) : (
        <RequestForm qrToken={token} maxText={MAX_TEXT} />
      )}
    </main>
  );
}
```

## `app/s/[token]/request-form.tsx`

```tsx
"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { azRequest as text } from "@/lib/i18n/az-request";
import { azTickets } from "@/lib/i18n/az-tickets";
import type { Upload } from "@/lib/tickets/create";
import { FILE_TYPES, MAX_FILES } from "@/lib/tickets/file-rules";
import { FAULT_TYPES } from "@/lib/tickets/status";
import { prepareFile } from "@/lib/uploads/prepare";
import { createSender, uploadFiles } from "@/lib/uploads/send";
import styles from "../request.module.css";
import { submitRequest, type RequestError } from "./actions";

interface Attached {
  id: number;
  name: string;
  blob: Blob;
  /** Object URL for image thumbnails; null for non-image files. */
  preview: string | null;
}

const ACCEPT = ["image/*", ...Object.keys(FILE_TYPES).filter((t) => t.startsWith("video/"))].join();

const subscribe = () => () => {};
const focus = (element: HTMLElement | null) => element?.focus();

export function RequestForm({ qrToken, maxText }: { qrToken: string; maxText: number }) {
  // Off until the script runs, so the browser never submits the form by itself.
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [faultType, setFaultType] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [files, setFiles] = useState<Attached[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<RequestError | null>(null);
  // Show inline errors only after the first submit attempt.
  const [attempted, setAttempted] = useState(false);
  // Set once the ticket exists; from then on only its files can be sent again.
  const [ticket, setTicket] = useState<{ number: number; unattached: string[] } | null>(null);
  /** Uploads of the ticket that have not arrived yet. */
  const [waiting, setWaiting] = useState<Upload[]>([]);
  const [sent, setSent] = useState(0);
  const [copied, setCopied] = useState(false);
  const busy = useRef(false);
  /** An earlier attempt got no answer, so it may have created the ticket. */
  const unanswered = useRef(false);
  const [maybeReceived, setMaybeReceived] = useState(false);
  const nextId = useRef(0);
  const faultsRef = useRef<HTMLFieldSetElement | null>(null);
  const phoneRef = useRef<HTMLInputElement | null>(null);
  const filesRef = useRef<Attached[]>([]);

  const faultErrorId = useId();
  const phoneErrorId = useId();

  const remaining = maxText - description.length;
  const nearLimit = remaining <= Math.max(50, Math.floor(maxText * 0.1));

  const faultMissing = attempted && !faultType;
  const phoneMissing = attempted && phone.trim() === "";

  // Keep a stable mirror of the list for the unmount cleanup.
  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  // Release object URLs on unmount.
  useEffect(() => {
    return () => {
      for (const f of filesRef.current) {
        if (f.preview) URL.revokeObjectURL(f.preview);
      }
    };
  }, []);

  function removeFile(id: number) {
    const target = files.find((f) => f.id === id);
    if (target?.preview) URL.revokeObjectURL(target.preview);
    setFiles((current) => current.filter((f) => f.id !== id));
  }

  async function addFiles(input: HTMLInputElement) {
    const picked = Array.from(input.files ?? []);
    input.value = ""; // the same file can be picked again
    setPreparing(true);
    const added: Attached[] = [];
    const rejected: string[] = [];
    // One at a time: decoding large photos together can run a phone out of memory.
    for (const file of picked) {
      if (files.length + added.length >= MAX_FILES) {
        rejected.push(text.tooMany);
        break;
      }
      const result = await prepareFile(file);
      if (result.ok) {
        const preview =
          result.blob.type.startsWith("image/") ? URL.createObjectURL(result.blob) : null;
        added.push({ id: nextId.current++, name: file.name, blob: result.blob, preview });
      } else {
        rejected.push(`${file.name}: ${text.fileProblems[result.problem]}`);
      }
    }
    setFiles((current) => [...current, ...added]);
    setProblems(rejected);
    setPreparing(false);
  }

  /** Runs one send at a time, whatever is tapped twice. */
  async function once(task: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setSending(true);
    try {
      await task();
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  async function upload(uploads: Upload[]) {
    setWaiting(uploads);
    setSent(0);
    if (!uploads.length) return;
    const failed = await uploadFiles(
      uploads,
      files.map((f) => f.blob),
      createSender(),
      () => setSent((n) => n + 1),
    );
    setWaiting(failed);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (preparing) return;
    setAttempted(true);
    // Focus the first invalid control, mirroring native validation.
    if (!faultType) {
      faultsRef.current?.querySelector<HTMLInputElement>('input[type="radio"]')?.focus();
      return;
    }
    if (phone.trim() === "") {
      phoneRef.current?.focus();
      return;
    }
    void once(async () => {
      setError(null);
      let result;
      try {
        result = await submitRequest({
          qrToken,
          faultType,
          description,
          contactPhone: phone,
          files: files.map(({ blob }) => ({ type: blob.type, size: blob.size })),
        });
      } catch (cause) {
        console.error("Could not send the request:", cause);
        unanswered.current = true;
        setError("failed");
        return;
      }
      if (!result.ok) {
        setMaybeReceived(unanswered.current);
        if (result.error === "failed") unanswered.current = true;
        setError(result.error);
        return;
      }
      const { number, uploads } = result;
      const unattached = files.filter((_, i) => !uploads.some((u) => u.index === i));
      setTicket({ number, unattached: unattached.map((f) => f.name) });
      await upload(uploads);
    });
  }

  async function copyNumber() {
    if (!ticket) return;
    try {
      await navigator.clipboard.writeText(String(ticket.number));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable — the number is still visible on screen.
    }
  }

  if (ticket) {
    return (
      <section>
        <h2 ref={focus} tabIndex={-1} className="success">
          {text.sent}
        </h2>
        <p>{text.number}</p>
        <div className={styles.numberRow}>
          <p className={styles.number}>
            {azTickets.number}
            {ticket.number}
          </p>
          <button
            type="button"
            className={`secondary ${styles.copy}`}
            onClick={() => void copyNumber()}
          >
            {copied ? "Kopyalandı" : "Kopyala"}
          </button>
        </div>
        {sending ? (
          <div role="status">
            <p>
              {text.uploading} {sent}/{waiting.length}. {text.keepOpen}
            </p>
            <progress className={styles.progress} value={sent} max={waiting.length || 1} />
          </div>
        ) : (
          <>
            {waiting.length > 0 && (
              <div role="alert">
                <p className="error">{text.uploadFailed}</p>
                <ul className={styles.failedList}>
                  {waiting.map((u) => (
                    <li key={u.path}>{files[u.index].name}</li>
                  ))}
                </ul>
                <button type="button" onClick={() => void once(() => upload(waiting))}>
                  {text.retry}
                </button>
              </div>
            )}
            {ticket.unattached.length > 0 && (
              <p className="error" role="alert">
                {text.unattached} {ticket.unattached.join(", ")}
              </p>
            )}
          </>
        )}
      </section>
    );
  }

  if (error === "already_open") {
    return <p role="status">{maybeReceived ? text.maybeReceived : text.errors.already_open}</p>;
  }

  return (
    <form
      className="form"
      method="post"
      onSubmit={submit}
      noValidate
      aria-busy={sending || preparing || undefined}
    >
      <fieldset className={styles.fields} disabled={!hydrated || sending}>
        <fieldset
          ref={faultsRef}
          className={styles.faults}
          aria-invalid={faultMissing || undefined}
          aria-describedby={faultMissing ? faultErrorId : undefined}
        >
          <legend>{azTickets.fault}</legend>
          {FAULT_TYPES.map((fault) => (
            <label key={fault} className={styles.fault}>
              <input
                type="radio"
                name="fault"
                value={fault}
                checked={faultType === fault}
                onChange={() => setFaultType(fault)}
                required
              />
              {azTickets.faults[fault]}
            </label>
          ))}
        </fieldset>
        {faultMissing && (
          <p className="error" id={faultErrorId} role="alert">
            {azTickets.fault} — seçim tələb olunur
          </p>
        )}

        <label className={styles.field}>
          <span>{text.description}</span>
          <textarea
            rows={4}
            maxLength={maxText}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <span className={styles.counter} data-warn={nearLimit || undefined}>
            {description.length} / {maxText}
          </span>
        </label>

        <div className={styles.field}>
          <label
            className={styles.picker}
            aria-disabled={preparing || files.length >= MAX_FILES || undefined}
          >
            <span className={styles.pickerIcon} aria-hidden="true">
              ＋
            </span>
            <span>{preparing ? text.preparing : text.files}</span>
            <input
              type="file"
              accept={ACCEPT}
              multiple
              disabled={preparing || files.length >= MAX_FILES}
              onChange={(e) => void addFiles(e.currentTarget)}
            />
          </label>
          <small className="muted">{text.filesHint}</small>
        </div>

        {problems.length > 0 && (
          <div className="error" role="alert">
            {problems.map((problem, i) => (
              <p key={i}>{problem}</p>
            ))}
          </div>
        )}

        {files.length > 0 && (
          <ul className={styles.files}>
            {files.map((file) => (
              <li key={file.id} className={styles.file}>
                <div className={styles.filePreview}>
                  {file.preview ? (
                    <img src={file.preview} alt="" />
                  ) : (
                    <span aria-hidden="true">📄</span>
                  )}
                </div>
                <span className={styles.fileName} title={file.name}>
                  {file.name}
                </span>
                <button
                  type="button"
                  className={styles.fileRemove}
                  aria-label={`${text.remove}: ${file.name}`}
                  disabled={preparing}
                  onClick={() => removeFile(file.id)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        <label className={styles.field}>
          <span>{azTickets.contactPhone}</span>
          <input
            ref={phoneRef}
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="+994 50 123 45 67"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={phoneMissing || undefined}
            aria-describedby={phoneMissing ? phoneErrorId : undefined}
            required
          />
          {phoneMissing && (
            <span className="error" id={phoneErrorId} role="alert">
              {azTickets.contactPhone} — tələb olunur
            </span>
          )}
        </label>

        {error && (
          <p className="error" role="alert">
            {text.errors[error]}
          </p>
        )}

        <div className={styles.submitBar}>
          <button type="submit" disabled={preparing}>
            {sending && <span className={styles.spinner} aria-hidden="true" />}
            {sending ? text.sending : text.submit}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
```

## `app/s/qr-token.ts`

```ts
/** The shape of equipment.qr_token. */
export const isQrToken = (value: string) => /^[0-9a-f]{32}$/.test(value);
```

## `app/s/request.module.css`

```css
/* ============================================================
   The public request page — Refined Operations Dashboard
   Made for a small phone screen.
   ============================================================ */

main.page {
  padding-top: var(--space-5, 1.25rem);
  padding-bottom: var(--space-6, 1.5rem);
  overflow-wrap: anywhere;
}

/* ---- Equipment info card ---- */
.equipment {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: baseline;
  gap: var(--space-1, 0.25rem) var(--space-4, 1rem);
  margin: 0 0 var(--space-4, 1rem);
  padding: var(--space-4, 1rem);
  background: var(--surface, #ffffff);
  border: 1px solid var(--border, #e2e8f0);
  border-radius: var(--radius-md, 10px);
  box-shadow: var(--shadow-card, 0 1px 2px rgba(15, 23, 42, 0.04));
}

.equipment dt {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-muted, #64748b);
}

.equipment dd {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--text, #0f172a);
}

/* ---- Field groups ---- */
.fields,
.faults {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.fields {
  display: flex;
  flex-direction: column;
  gap: var(--space-4, 1rem);
}

/* ---- Fault-type selection ---- */
.faults {
  display: flex;
  flex-direction: column;
  gap: var(--space-2, 0.5rem);
}

.faults legend {
  margin-bottom: var(--space-2, 0.5rem);
  padding: 0;
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--text, #0f172a);
}

/* Large tappable rows; overrides the column layout of .form label. */
.faults label.fault {
  position: relative;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: var(--space-3, 0.75rem);
  min-height: var(--touch, 44px);
  margin-bottom: 0;
  padding: 0.75rem 1rem;
  background: var(--surface, #ffffff);
  border: 1px solid var(--border, #e2e8f0);
  border-radius: var(--radius-sm, 6px);
  font-weight: 500;
  color: var(--text, #0f172a);
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
  -webkit-tap-highlight-color: transparent;
}

.faults label.fault:hover {
  border-color: var(--border-strong, #cbd5e1);
  background: var(--bg-subtle, #f8fafc);
}

.faults label.fault:has(input:checked) {
  border-color: var(--accent, #1d4ed8);
  background: var(--accent-soft, #eff6ff);
  box-shadow: 0 0 0 1px var(--accent, #1d4ed8);
}

/* Checkmark on the selected card */
.faults label.fault:has(input:checked)::after {
  content: "✓";
  display: grid;
  place-items: center;
  width: 1.25rem;
  height: 1.25rem;
  margin-left: auto;
  border-radius: 999px;
  background: var(--accent, #1d4ed8);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
}

.faults label.fault:has(input:focus-visible) {
  box-shadow: var(--shadow-focus, 0 0 0 3px rgba(29, 78, 216, 0.25));
}

.fault input {
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
  margin: 0;
  accent-color: var(--accent, #1d4ed8);
  cursor: pointer;
}

/* ---- Labelled field with a hint / counter ---- */
.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1, 0.25rem);
}

.counter {
  align-self: flex-end;
  font-size: 0.75rem;
  color: var(--text-muted, #64748b);
  font-variant-numeric: tabular-nums;
}

.counter[data-warn="true"] {
  color: var(--warning, #b45309);
  font-weight: 600;
}

/* ---- File picker (drop-zone style) ---- */
label.picker {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-1, 0.25rem);
  min-height: calc(var(--touch, 44px) * 2);
  padding: var(--space-4, 1rem);
  border: 2px dashed var(--border-strong, #cbd5e1);
  border-radius: var(--radius-md, 10px);
  background: var(--bg-subtle, #f8fafc);
  color: var(--text-muted, #64748b);
  font-size: 0.875rem;
  font-weight: 500;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

label.picker:hover {
  border-color: var(--accent, #1d4ed8);
  background: var(--accent-soft, #eff6ff);
  color: var(--accent, #1d4ed8);
}

label.picker:focus-within {
  border-color: var(--accent, #1d4ed8);
  box-shadow: var(--shadow-focus, 0 0 0 3px rgba(29, 78, 216, 0.25));
}

label.picker[aria-disabled="true"] {
  opacity: 0.6;
  cursor: not-allowed;
}

label.picker input[type="file"] {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: inherit;
}

.pickerIcon {
  font-size: 1.5rem;
  line-height: 1;
}

/* ---- Attached files (thumbnail grid) ---- */
.files {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(6rem, 1fr));
  gap: var(--space-2, 0.5rem);
  margin: 0;
  padding: 0;
  list-style: none;
}

.file {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-1, 0.25rem);
  min-width: 0;
  padding: var(--space-2, 0.5rem);
  background: var(--surface, #ffffff);
  border: 1px solid var(--border, #e2e8f0);
  border-radius: var(--radius-sm, 6px);
  font-size: 0.75rem;
}

.filePreview {
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  width: 100%;
  overflow: hidden;
  border-radius: calc(var(--radius-sm, 6px) - 2px);
  background: var(--bg-subtle, #f8fafc);
  color: var(--text-muted, #64748b);
  font-size: 1.5rem;
}

.filePreview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.fileName {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text, #0f172a);
}

.fileRemove {
  position: absolute;
  top: var(--space-1, 0.25rem);
  right: var(--space-1, 0.25rem);
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.65);
  color: #fff;
  font-size: 1rem;
  line-height: 1;
  cursor: pointer;
}

.fileRemove:hover {
  background: rgba(15, 23, 42, 0.85);
}

/* ---- Upload progress ---- */
.progress {
  width: 100%;
  height: 0.5rem;
  border-radius: 999px;
  overflow: hidden;
  accent-color: var(--accent, #1d4ed8);
}

.progress::-webkit-progress-bar {
  background: var(--border, #e2e8f0);
  border-radius: 999px;
}

.progress::-webkit-progress-value {
  background: var(--accent, #1d4ed8);
  border-radius: 999px;
}

.progress::-moz-progress-bar {
  background: var(--accent, #1d4ed8);
  border-radius: 999px;
}

/* ---- Sticky submit bar ---- */
.submitBar {
  position: sticky;
  bottom: 0;
  z-index: 1;
  padding: var(--space-3, 0.75rem) 0 max(var(--space-3, 0.75rem), env(safe-area-inset-bottom));
  background: linear-gradient(to top, var(--bg, #ffffff) 65%, transparent);
}

.submitBar button {
  width: 100%;
}

/* Spinner inside the submit button */
.spinner {
  display: inline-block;
  width: 1rem;
  height: 1rem;
  margin-right: var(--space-2, 0.5rem);
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 999px;
  vertical-align: -0.15em;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation-duration: 2s;
  }
}

/* ---- Ticket number display ---- */
.numberRow {
  display: flex;
  align-items: center;
  gap: var(--space-3, 0.75rem);
  flex-wrap: wrap;
}

.number {
  margin: 0;
  font-size: 2.5rem;
  font-weight: 700;
  line-height: 1.1;
  color: var(--text, #0f172a);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
}

.copy {
  min-height: 2.25rem;
  padding: 0.25rem 0.75rem;
  font-size: 0.8125rem;
}

/* ---- Success section (ticket created) ---- */
main.page section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3, 0.75rem);
  padding: var(--space-5, 1.25rem);
  background: var(--surface, #ffffff);
  border: 1px solid var(--border, #e2e8f0);
  border-radius: var(--radius-md, 10px);
  box-shadow: var(--shadow-card, 0 1px 2px rgba(15, 23, 42, 0.04));
}

main.page section > p {
  margin: 0;
}

/* Success heading focus ring (programmatic focus target) */
main.page section h2[tabindex="-1"] {
  scroll-margin-top: var(--space-4, 1rem);
  padding: var(--space-1, 0.25rem);
  margin: calc(var(--space-1, 0.25rem) * -1);
  border-radius: var(--radius-sm, 6px);
}

main.page section h2[tabindex="-1"]:focus-visible {
  outline: none;
  box-shadow: var(--shadow-focus, 0 0 0 3px rgba(29, 78, 216, 0.25));
}

/* Status blocks inside the success section */
main.page section div[role="status"],
main.page section div[role="alert"] {
  display: flex;
  flex-direction: column;
  gap: var(--space-2, 0.5rem);
  padding: var(--space-3, 0.75rem) var(--space-4, 1rem);
  border-radius: var(--radius-sm, 6px);
}

main.page section div[role="alert"] {
  background: var(--danger-soft, #fef2f2);
  border: 1px solid #fecaca;
}

main.page section div[role="status"] {
  background: var(--bg-subtle, #f8fafc);
  border: 1px solid var(--border, #e2e8f0);
}

main.page section div[role="status"] > p,
main.page section div[role="alert"] > p {
  margin: 0;
}

/* Failed upload list inside the success section */
.failedList {
  margin: 0;
  padding-left: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: var(--space-1, 0.25rem);
  font-size: 0.875rem;
}

/* ---- "Already open" notice ---- */
.notice {
  margin: var(--space-4, 1rem) 0 0;
  padding: var(--space-4, 1rem);
  background: var(--bg-subtle, #f8fafc);
  border: 1px solid var(--border, #e2e8f0);
  border-radius: var(--radius-md, 10px);
  font-size: 0.9375rem;
  line-height: 1.5;
}

main.page > p[role="status"] {
  margin: var(--space-4, 1rem) 0 0;
  font-size: 0.9375rem;
  line-height: 1.5;
}
```

## `lib/i18n/az-request.ts`

```ts
// Text of the public request page (/s/<qr_token>).
import type { RequestError } from "@/app/s/[token]/actions";
import type { FileProblem } from "@/lib/uploads/prepare";
import { MAX_FILES, MAX_VIDEO_BYTES } from "@/lib/tickets/file-rules";
import { az } from "./az";

const videoMb = MAX_VIDEO_BYTES / 1024 / 1024;

const errors: Record<RequestError, string> = {
  fault_type: "Nasazlıq növünü seçin.",
  phone: az.common.invalidPhone,
  description: "Təsvir çox uzundur.",
  files: "Fayllar qəbul edilmədi. Onları silib yenidən əlavə edin.",
  not_found: "Bu QR kod artıq aktiv deyil.",
  already_open: "Bu soyuducu üçün artıq açıq müraciət var. Yenisini göndərməyə ehtiyac yoxdur.",
  rate_limit: "Çox sayda cəhd edildi. Təxminən bir saatdan sonra yenidən cəhd edin.",
  failed: "Müraciəti göndərmək olmadı. İnterneti yoxlayıb yenidən cəhd edin.",
};

const fileProblems: Record<FileProblem, string> = {
  type: "bu fayl növü qəbul edilmir. Foto və ya video (MP4, MOV, WEBM) seçin.",
  unreadable: "faylı oxumaq olmadı. Başqa fayl seçin.",
  too_large: `fayl çox böyükdür. Video ən çox ${videoMb} MB ola bilər.`,
};

export const azRequest = {
  description: `Təsvir ${az.common.optional}`,
  files: `Foto və video ${az.common.optional}`,
  filesHint: `Ən çox ${MAX_FILES} fayl. Video ən çox ${videoMb} MB.`,
  tooMany: `Ən çox ${MAX_FILES} fayl əlavə etmək olar.`,
  preparing: "Fayllar hazırlanır…",
  remove: "Sil",
  maybeReceived:
    "Bu soyuducu üçün açıq müraciət var. Ehtimal ki, əvvəlki cəhdiniz çatıb, amma foto və videolar yüklənməmiş ola bilər.",
  submit: "Müraciəti göndər",
  sending: "Göndərilir…",
  sent: "Müraciətiniz göndərildi",
  number: "Müraciət nömrəsi:",
  uploading: "Fayllar yüklənir:",
  keepOpen: "Səhifəni bağlamayın.",
  uploadFailed: "Müraciət qeydə alınıb, amma bu fayllar yüklənmədi:",
  retry: "Faylları yenidən göndər",
  unattached: "Müraciət qeydə alınıb, amma bu faylları əlavə etmək mümkün olmadı:",
  errors,
  fileProblems,
} as const;
```

## `lib/tickets/create.ts`

```ts
import "server-only";
import { randomUUID } from "node:crypto";
import { normalizePhone } from "@/lib/auth/identifier";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkFile, MAX_FILES, TICKET_BUCKET, type FileInfo } from "./file-rules";
import { MAX_TEXT } from "./perform";
import { FAULT_TYPES, type FaultType } from "./status";

export interface NewTicket {
  qrToken: string;
  faultType: string;
  description?: string;
  contactPhone: string;
  /** Only what the browser says about each file; the files themselves go straight to Storage. */
  files?: readonly FileInfo[];
  source?: string;
  externalRef?: string;
}

export type CreateTicketError =
  | "fault_type"
  | "phone"
  | "description"
  | "files"
  | "not_found"
  | "already_open";

export interface Upload {
  /** Position in NewTicket.files. */
  index: number;
  path: string;
  /** For storage.from(TICKET_BUCKET).uploadToSignedUrl(path, token, file). */
  token: string;
}

export type CreateTicketResult =
  | { ok: true; number: number; uploads: Upload[] }
  | { ok: false; error: CreateTicketError };

const isFaultType = (value: string): value is FaultType =>
  (FAULT_TYPES as readonly string[]).includes(value);

/**
 * Opens a ticket. The caller decides who may do so (the public form limits the rate).
 * Throws when the database cannot be reached.
 */
export async function createTicket(input: NewTicket): Promise<CreateTicketResult> {
  const { faultType, files = [] } = input;
  if (!isFaultType(faultType)) return { ok: false, error: "fault_type" };
  const phone = normalizePhone(input.contactPhone);
  if (!phone) return { ok: false, error: "phone" };
  const description = input.description?.trim() || undefined;
  if (description && description.length > MAX_TEXT) return { ok: false, error: "description" };

  const id = randomUUID();
  if (files.length > MAX_FILES) return { ok: false, error: "files" };
  const attachments: { path: string; kind: string }[] = [];
  for (const [index, file] of files.entries()) {
    const rule = checkFile(file);
    if (!rule) return { ok: false, error: "files" };
    attachments.push({ path: `tickets/${id}/${index + 1}.${rule.extension}`, kind: rule.kind });
  }

  const db = createAdminClient();
  const { data: number, error } = await db.rpc("create_ticket", {
    p_id: id,
    p_qr_token: input.qrToken,
    p_fault_type: faultType,
    p_contact_phone: phone,
    p_description: description,
    p_source: input.source,
    p_external_ref: input.externalRef,
    p_files: attachments,
  });
  // unique_violation: the fridge already has an open ticket.
  if (error?.code === "23505") return { ok: false, error: "already_open" };
  if (error) throw new Error("Could not create the ticket", { cause: error });
  if (number === null) return { ok: false, error: "not_found" };

  // The ticket exists now: a file that cannot be given an address is left out, not fatal.
  const signed = await Promise.all(
    attachments.map(async ({ path }, index) => {
      const { data, error } = await db.storage.from(TICKET_BUCKET).createSignedUploadUrl(path);
      if (error) {
        console.error("Could not sign an upload:", error);
        return null;
      }
      return { index, path, token: data.token };
    }),
  );
  return { ok: true, number, uploads: signed.filter((u) => u !== null) };
}
```

## `lib/uploads/prepare.ts`

```ts
// Runs in the browser, before anything is sent: photos are made smaller, files that
// cannot be attached are turned away.
import { checkFile, FILE_TYPES } from "@/lib/tickets/file-rules";

export const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.8;

export type FileProblem = "type" | "unreadable" | "too_large";
export type Prepared = { ok: true; blob: Blob } | { ok: false; problem: FileProblem };

/** The size with the longest side at most `max`; never enlarged. */
export function fitWithin(width: number, height: number, max = MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Throws or returns null when the browser cannot decode or encode the picture. */
async function compressPhoto(file: Blob): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const canvas = document.createElement("canvas");
    Object.assign(canvas, fitWithin(bitmap.width, bitmap.height));
    const context = canvas.getContext("2d");
    if (!context) return null;
    // Transparent parts would turn black in a JPEG.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
  } finally {
    bitmap.close();
  }
}

/** What to upload for a chosen file: its type and size are what the server is told. */
export async function prepareFile(file: Blob, compress = compressPhoto): Promise<Prepared> {
  let blob = file;
  // Any picture the browser can decode (HEIC too, where it can) is sent as a JPEG.
  if (file.type.startsWith("image/")) {
    const compressed = await compress(file).catch(() => null);
    if (!compressed) return { ok: false, problem: "unreadable" };
    blob = compressed;
  } else if (!Object.hasOwn(FILE_TYPES, file.type)) {
    return { ok: false, problem: "type" };
  }
  if (blob.size === 0) return { ok: false, problem: "unreadable" };
  return checkFile(blob) ? { ok: true, blob } : { ok: false, problem: "too_large" };
}
```

## `lib/uploads/send.ts`

```ts
// Runs in the browser: files go straight to Storage with the signed tokens of createTicket,
// never through our server.
import { createClient } from "@supabase/supabase-js";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";
import type { Upload } from "@/lib/tickets/create";
import { TICKET_BUCKET } from "@/lib/tickets/file-rules";

export type SendFile = (upload: Upload, blob: Blob) => Promise<void>;

export function createSender(): SendFile {
  const storage = createClient(supabaseUrl(), supabasePublishableKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }).storage.from(TICKET_BUCKET);

  return async ({ path, token }, blob) => {
    const { error } = await storage.uploadToSignedUrl(path, token, blob, {
      contentType: blob.type,
    });
    // 409, already there: an earlier try arrived and only its answer was lost.
    if (error && error.statusCode !== "409") throw error;
  };
}

/**
 * Sends the files one at a time and returns the uploads that failed, to be tried again
 * with the same tokens. `blobs` is in the order the files were declared in.
 */
export async function uploadFiles(
  uploads: readonly Upload[],
  blobs: readonly Blob[],
  send: SendFile,
  onSent: () => void,
): Promise<Upload[]> {
  const failed: Upload[] = [];
  for (const upload of uploads) {
    try {
      await send(upload, blobs[upload.index]);
      onSent();
    } catch (error) {
      console.error("Upload failed:", error);
      failed.push(upload);
    }
  }
  return failed;
}
```

## `tests/unit/request-action.test.ts`

```ts
// The public form's server action: anyone can call it, with anything.
import { createHash } from "node:crypto";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { submitRequest } from "@/app/s/[token]/actions";
import { createAdminClient } from "@/lib/supabase/admin";
import { createTicket } from "@/lib/tickets/create";

const requestHeaders = vi.hoisted(() => new Map<string, string>());

vi.mock("next/headers", () => ({ headers: async () => requestHeaders }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));
vi.mock("@/lib/tickets/create", () => ({ createTicket: vi.fn() }));

const TOKEN = "0123456789abcdef0123456789abcdef";
const valid = {
  qrToken: TOKEN,
  faultType: "door",
  description: "",
  contactPhone: "050 123 45 67",
  files: [{ type: "image/jpeg", size: 1000 }],
};
const created = { ok: true as const, number: 42, uploads: [{ index: 0, path: "p", token: "t" }] };
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

const rpc = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  requestHeaders.clear();
  requestHeaders.set("x-forwarded-for", "203.0.113.7, 10.0.0.1");
  rpc.mockResolvedValue({ data: true, error: null });
  vi.mocked(createAdminClient).mockReturnValue({ rpc } as never);
  vi.mocked(createTicket).mockResolvedValue(created);
});

describe("invalid input", () => {
  test.each([
    ["failed", null],
    ["failed", "text"],
    ["not_found", { ...valid, qrToken: "abc" }],
    ["not_found", { ...valid, qrToken: [TOKEN] }],
    ["fault_type", { ...valid, faultType: "broken" }],
    ["fault_type", { ...valid, faultType: undefined }],
    ["phone", { ...valid, contactPhone: "123" }],
    ["phone", { ...valid, contactPhone: 501234567 }],
    ["description", { ...valid, description: "a".repeat(2001) }],
    ["description", { ...valid, description: { trim: "no" } }],
    ["files", { ...valid, files: "none" }],
    ["files", { ...valid, files: [null] }],
    ["files", { ...valid, files: [{ type: "application/pdf", size: 10 }] }],
    ["files", { ...valid, files: [{ type: "video/mp4", size: 51 * 1024 * 1024 }] }],
    ["files", { ...valid, files: [{ type: "image/jpeg", size: "10" }] }],
    ["files", { ...valid, files: Array(6).fill(valid.files[0]) }],
  ])("%s: no hit is spent and no ticket is made", async (error, input) => {
    expect(await submitRequest(input)).toEqual({ ok: false, error });
    expect(rpc).not.toHaveBeenCalled();
    expect(createTicket).not.toHaveBeenCalled();
  });
});

describe("rate limit", () => {
  const hit = (key: string, max: number) => [
    "take_rate_limit",
    { limit_key: key, max_hits: max, window_seconds: 3600 },
  ];

  test("counts the first forwarded address, hashed, and the fridge", async () => {
    await submitRequest(valid);
    expect(rpc.mock.calls).toEqual([
      hit(`request:ip:${hash("203.0.113.7")}`, 20),
      hit(`request:qr:${TOKEN}`, 5),
    ]);
  });

  test("a blocked address does not use up the fridge's attempts", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    expect(await submitRequest(valid)).toEqual({ ok: false, error: "rate_limit" });
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(createTicket).not.toHaveBeenCalled();
  });

  test("the fridge limit stops the request too", async () => {
    rpc.mockResolvedValueOnce({ data: true, error: null });
    rpc.mockResolvedValueOnce({ data: false, error: null });
    expect(await submitRequest(valid)).toEqual({ ok: false, error: "rate_limit" });
    expect(createTicket).not.toHaveBeenCalled();
  });

  test("when it cannot be checked, nothing is created", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "db down" } });
    expect(await submitRequest(valid)).toEqual({ ok: false, error: "failed" });
    expect(createTicket).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalled();
  });
});

describe("creating", () => {
  test("passes on only the expected fields", async () => {
    const result = await submitRequest({
      ...valid,
      source: "forged",
      externalRef: "forged",
      files: [{ type: "image/jpeg", size: 1000, path: "forged" }],
    });
    expect(result).toEqual(created);
    expect(vi.mocked(createTicket).mock.calls).toEqual([[valid]]);
  });

  test("returns the refusal of createTicket", async () => {
    vi.mocked(createTicket).mockResolvedValue({ ok: false, error: "already_open" });
    expect(await submitRequest(valid)).toEqual({ ok: false, error: "already_open" });
  });

  test("an unexpected error is logged and not shown", async () => {
    vi.mocked(createTicket).mockRejectedValue(new Error("secret detail"));
    expect(await submitRequest(valid)).toEqual({ ok: false, error: "failed" });
    expect(console.error).toHaveBeenCalled();
  });
});
```

## `tests/unit/request-page.test.ts`

```ts
// The page behind the QR code: what it reads, and when it offers the form.
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, test, vi } from "vitest";
import PublicEquipmentPage from "@/app/s/[token]/page";
import { azRequest } from "@/lib/i18n/az-request";
import { azTickets } from "@/lib/i18n/az-tickets";
import { createAdminClient } from "@/lib/supabase/admin";

vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));

const TOKEN = "0123456789abcdef0123456789abcdef";
const fridge = { code: "AZ-000001", model: "M1", customers: { name: "Mağaza 1" } };
const selects: string[] = [];

function database({ equipment = fridge as typeof fridge | null, openTickets = 0 } = {}) {
  vi.mocked(createAdminClient).mockReturnValue({
    from: (table: string) => {
      const answer =
        table === "equipment" ? { data: equipment, error: null } : { count: openTickets, error: null };
      const query = {
        select: (columns: string) => {
          selects.push(`${table}: ${columns}`);
          return query;
        },
        eq: () => query,
        in: () => query,
        is: () => query,
        maybeSingle: async () => answer,
        then: (resolve: (value: typeof answer) => void) => resolve(answer),
      };
      return query;
    },
  } as never);
}

const render = async (token = TOKEN) =>
  renderToStaticMarkup(await PublicEquipmentPage({ params: Promise.resolve({ token }) }));

describe("public request page", () => {
  beforeEach(() => {
    selects.length = 0;
  });

  test("shows the fridge and the form with the six fault types", async () => {
    database();
    const html = await render();
    for (const shown of ["AZ-000001", "M1", "Mağaza 1", ...Object.values(azTickets.faults)]) {
      expect(html).toContain(shown);
    }
    expect(selects).toEqual([
      "equipment: code, model, customers!inner(name)",
      "tickets: equipment!inner(qr_token)",
    ]);
  });

  test("with an open ticket there is a notice and no form", async () => {
    database({ openTickets: 1 });
    const html = await render();
    expect(html).toContain(azRequest.errors.already_open);
    expect(html).not.toContain("<form");
  });

  test("a bad token or an unknown fridge is 404", async () => {
    const notFound = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };
    database({ equipment: null });
    await expect(render()).rejects.toMatchObject(notFound);
    await expect(render("nope")).rejects.toMatchObject(notFound);
  });
});
```

## `tests/unit/request-uploads.test.ts`

```ts
// The browser side of attaching files: what is accepted, and sending with retry.
import { createClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fitWithin, prepareFile } from "@/lib/uploads/prepare";
import { createSender, uploadFiles } from "@/lib/uploads/send";

vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/env", () => ({
  supabaseUrl: () => "http://storage.test",
  supabasePublishableKey: () => "key",
}));

const MB = 1024 * 1024;
const blob = (type: string, size = 10) => new Blob([new Uint8Array(size)], { type });

describe("preparing a file", () => {
  test("fits the longest side, without enlarging", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(10000, 1)).toEqual({ width: 1600, height: 1 });
  });

  test("a photo is replaced by the compressed one, whatever its size was", async () => {
    const small = blob("image/jpeg");
    const compress = async () => small;
    for (const type of ["image/png", "image/heic"]) {
      expect(await prepareFile(blob(type, 11 * MB), compress)).toEqual({ ok: true, blob: small });
    }
  });

  test("a photo the browser cannot decode is refused", async () => {
    const unreadable = { ok: false, problem: "unreadable" };
    const throws = async () => Promise.reject(new Error("decode"));
    expect(await prepareFile(blob("image/jpeg"), throws)).toEqual(unreadable);
    expect(await prepareFile(blob("image/jpeg"), async () => null)).toEqual(unreadable);
  });

  test("a video is sent as it is, up to the limit", async () => {
    const video = blob("video/quicktime");
    expect(await prepareFile(video)).toEqual({ ok: true, blob: video });
    expect(await prepareFile(blob("video/mp4", 50 * MB + 1))).toEqual({
      ok: false,
      problem: "too_large",
    });
    expect(await prepareFile(blob("video/mp4", 0))).toEqual({ ok: false, problem: "unreadable" });
  });

  test("other types are refused", async () => {
    for (const type of ["application/pdf", "video/avi", ""]) {
      expect(await prepareFile(blob(type))).toEqual({ ok: false, problem: "type" });
    }
  });
});

describe("sending", () => {
  const uploads = [
    { index: 0, path: "a", token: "ta" },
    { index: 2, path: "c", token: "tc" },
  ];
  const blobs = [blob("image/jpeg", 1), blob("image/jpeg", 2), blob("video/mp4", 3)];
  const uploadToSignedUrl = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(createClient).mockReturnValue({
      storage: { from: () => ({ uploadToSignedUrl }) },
    } as never);
  });

  test("returns the failed uploads, with their tokens, after trying them all", async () => {
    const send = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
    const onSent = vi.fn();
    expect(await uploadFiles(uploads, blobs, send, onSent)).toEqual([uploads[0]]);
    expect(send.mock.calls).toEqual([
      [uploads[0], blobs[0]],
      [uploads[1], blobs[2]],
    ]);
    expect(onSent).toHaveBeenCalledTimes(1);
  });

  test("uploads to the signed address with the file's type", async () => {
    uploadToSignedUrl.mockResolvedValue({ error: null });
    await createSender()(uploads[1], blobs[2]);
    expect(uploadToSignedUrl).toHaveBeenCalledWith("c", "tc", blobs[2], {
      contentType: "video/mp4",
    });
  });

  test("a file that is already there counts as sent; other errors do not", async () => {
    uploadToSignedUrl.mockResolvedValueOnce({ error: { statusCode: "409" } });
    await expect(createSender()(uploads[0], blobs[0])).resolves.toBeUndefined();
    uploadToSignedUrl.mockResolvedValueOnce({ error: { statusCode: "403" } });
    await expect(createSender()(uploads[0], blobs[0])).rejects.toEqual({ statusCode: "403" });
  });
});
```
