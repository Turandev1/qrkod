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

/** What the public form can show: also a refusal made before a ticket is attempted. */
export type RequestError = CreateTicketError | "rate_limit" | "failed";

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
