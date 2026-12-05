// Connecting a technician to the bot: the site makes a one-time code, the person brings it
// to the bot with "/start <code>", and the webhook stores their chat.
import "server-only";
import { randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const CODE_MINUTES = 15;

/** For the signed-in user only: check the permission first. Replaces an earlier code. */
export async function createConnectCode(userId: string): Promise<string> {
  // 32 characters of [A-Za-z0-9_-]; Telegram takes up to 64.
  const code = randomBytes(24).toString("base64url");
  const { error } = await createAdminClient()
    .from("telegram_links")
    .upsert({
      user_id: userId,
      code,
      expires_at: new Date(Date.now() + CODE_MINUTES * 60_000).toISOString(),
    });
  if (error) throw new Error("Could not store the code", { cause: error });
  return code;
}

/** False: the code is unknown or expired, or its user may no longer sign in. */
export async function connectChat(code: string, chatId: string): Promise<boolean> {
  const db = createAdminClient();
  // Deleting is what claims the code: it works once, even for two calls at the same time.
  const link = await db
    .from("telegram_links")
    .delete()
    .eq("code", code)
    .gt("expires_at", new Date().toISOString())
    .select("user_id")
    .maybeSingle();
  if (link.error) throw new Error("Could not read the code", { cause: link.error });
  if (!link.data) return false;

  const userId = link.data.user_id;
  const profile = await db
    .from("profiles")
    .update({ telegram_chat_id: chatId })
    .eq("id", userId)
    .eq("is_active", true)
    .is("deleted_at", null)
    .select("id");
  if (profile.error) throw new Error("Could not store the chat", { cause: profile.error });
  if (!profile.data.length) return false;

  // The assignments that could not be delivered (not connected, bot blocked). The sender
  // drops those that no longer matter. The old date makes them due at once, whatever
  // the difference between this clock and the database's.
  const waiting = await db
    .from("outbox")
    .update({
      status: "pending",
      attempts: 0,
      last_error: null,
      next_attempt_at: new Date(0).toISOString(),
    })
    .eq("status", "failed")
    .eq("payload->>technician_id", userId);
  // The chat is connected all the same.
  if (waiting.error) console.error("Could not requeue the notifications:", waiting.error);
  return true;
}

/**
 * Forgets the user's chat and any unused code, so that messages never reach whoever had the
 * account before. For callers that checked the right to change the account.
 */
export async function disconnectChat(userId: string): Promise<boolean> {
  const db = createAdminClient();
  const [code, chat] = await Promise.all([
    db.from("telegram_links").delete().eq("user_id", userId),
    db.from("profiles").update({ telegram_chat_id: null }).eq("id", userId),
  ]);
  const error = code.error ?? chat.error;
  if (error) console.error("Could not disconnect Telegram:", error.code, error.message);
  return !error;
}
