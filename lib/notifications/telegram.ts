// The Telegram Bot API. Messages are plain text (no parse_mode): they carry what the public typed.
// The request address contains the bot token, so neither it nor a fetch error is ever logged.
import "server-only";
import type { ChannelAdapter, SendResult } from "./adapter";

const TIMEOUT_MS = 10_000;

export async function sendMessage(token: string, chatId: string, text: string): Promise<SendResult> {
  let response: Response;
  try {
    response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, link_preview_options: { is_disabled: true } }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    // Only the name: the message of a fetch error can carry the address.
    const name = error instanceof Error ? error.name : "unknown";
    return { ok: false, error: `network: ${name}`, retry: true };
  }
  if (response.ok) return { ok: true };

  const body = (await response.json().catch(() => null)) as {
    description?: unknown;
    parameters?: { retry_after?: unknown };
  } | null;
  const description =
    typeof body?.description === "string"
      ? body.description.replaceAll(token, "***").slice(0, 200)
      : "";
  const retryAfter = body?.parameters?.retry_after;
  return {
    ok: false,
    error: `telegram ${response.status}: ${description}`,
    // 400 and 403: the chat is wrong or the bot is blocked; sending again cannot help.
    retry: response.status !== 400 && response.status !== 403,
    retryAfterSeconds:
      response.status === 429 && typeof retryAfter === "number" ? retryAfter : undefined,
  };
}

export const telegramAdapter = (token: string): ChannelAdapter => ({
  send: ({ text }, { chatId }) => sendMessage(token, chatId, text),
});
