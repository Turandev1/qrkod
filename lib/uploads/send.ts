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
