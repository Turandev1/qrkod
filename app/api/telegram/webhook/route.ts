// Updates from Telegram. No session: the secret header proves the sender, and what a person
// typed to the bot is untrusted. The only thing understood is "/start <code>".
import { after } from "next/server";
import { telegramBotToken, telegramWebhookSecret } from "@/lib/env";
import { azNotifications } from "@/lib/i18n/az/notifications";
import { connectChat } from "@/lib/notifications/connect";
import { matchesSecret } from "@/lib/notifications/secret";
import { sendPendingSafely } from "@/lib/notifications/send";
import { sendMessage } from "@/lib/notifications/telegram";

/** The code and chat of a "/start <code>" written in a private chat, else null. */
function startCommand(update: unknown): { code: string; chatId: string } | null {
  const message = (
    update as { message?: { text?: unknown; chat?: { id?: unknown; type?: unknown } } } | null
  )?.message;
  const chat = message?.chat;
  if (chat?.type !== "private" || !Number.isSafeInteger(chat.id)) return null;
  if (typeof message?.text !== "string") return null;
  const code = /^\/start ([A-Za-z0-9_-]{1,64})$/.exec(message.text)?.[1];
  return code ? { code, chatId: String(chat.id) } : null;
}

export async function POST(request: Request) {
  const secret = request.headers.get("x-telegram-bot-api-secret-token");
  if (!matchesSecret(secret, telegramWebhookSecret())) return new Response(null, { status: 401 });

  const command = startCommand(await request.json().catch(() => null));
  // 200 also for what is ignored, or Telegram would send it again.
  if (!command) return new Response(null, { status: 200 });

  let connected: boolean;
  try {
    connected = await connectChat(command.code, command.chatId);
  } catch (error) {
    console.error("Could not connect Telegram:", error);
    return new Response(null, { status: 500 });
  }
  if (connected) after(sendPendingSafely);

  const token = telegramBotToken();
  if (token) {
    const reply = connected ? azNotifications.connected : azNotifications.invalidLink;
    const sent = await sendMessage(token, command.chatId, reply);
    if (!sent.ok) console.error("Could not reply on Telegram:", sent.error);
  }
  return new Response(null, { status: 200 });
}
