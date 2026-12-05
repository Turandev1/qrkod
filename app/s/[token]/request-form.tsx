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