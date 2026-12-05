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