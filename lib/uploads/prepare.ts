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
