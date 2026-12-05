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
