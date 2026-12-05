// Retries what is still unsent. Called by the cron in vercel.json, which sends CRON_SECRET.
import { cronSecret } from "@/lib/env";
import { matchesSecret } from "@/lib/notifications/secret";
import { sendPendingNotifications } from "@/lib/notifications/send";

export async function GET(request: Request) {
  const secret = cronSecret();
  if (!matchesSecret(request.headers.get("authorization"), secret && `Bearer ${secret}`)) {
    return new Response(null, { status: 401 });
  }
  try {
    await sendPendingNotifications();
  } catch (error) {
    console.error("Could not send the notifications:", error);
    return new Response(null, { status: 500 });
  }
  return Response.json({ ok: true });
}
