"use server";

// The public form: no login, so everything that arrives here is untrusted and limited.
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { normalizePhone } from "@/lib/auth/identifier";
import { sendPendingSafely } from "@/lib/notifications/send";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  createTicket,
  type CreateTicketResult,
  type NewTicket,
  type RequestError,
} from "@/lib/tickets/create";
import { checkFile, MAX_FILES, type FileInfo } from "@/lib/tickets/file-rules";
import { MAX_TEXT } from "@/lib/tickets/perform";
import { FAULT_TYPES } from "@/lib/tickets/status";
import { isQrToken } from "./qr-token";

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
    const result = await createTicket(request);
    // The admins are told after the response: the person does not wait for Telegram.
    if (result.ok) after(sendPendingSafely);
    return result;
  } catch (error) {
    console.error("Public request failed:", error);
    return { ok: false, error: "failed" };
  }
}
