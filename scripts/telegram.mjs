// node --env-file=.env.local scripts/telegram.mjs webhook | poll
//   webhook: tells Telegram to call APP_URL/api/telegram/webhook (the deployed site).
//   poll:    local development. Telegram cannot reach localhost, so this asks for the updates
//            and passes them on. It removes the webhook of the bot: use a separate test bot.
import { setTimeout as sleep } from "node:timers/promises";

const PATH = "/api/telegram/webhook";
const LOCAL = `http://localhost:3000${PATH}`;
const POLL_SECONDS = 50;

const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_WEBHOOK_SECRET: secret, APP_URL } = process.env;

function stop(message) {
  console.error(message);
  process.exit(1);
}

// The address contains the token, so neither it nor a fetch error is printed.
async function api(method, body, timeoutMs = 15_000) {
  let response;
  try {
    response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new Error(`${method}: network error (${error.name})`);
  }
  const data = await response.json().catch(() => null);
  if (!data?.ok) throw new Error(`${method}: ${data?.description ?? response.status}`);
  return data.result;
}

async function webhook() {
  if (!APP_URL || !URL.canParse(APP_URL) || new URL(APP_URL).protocol !== "https:") {
    stop("APP_URL must be the https address of the deployed site.");
  }
  const url = new URL(PATH, APP_URL).href;
  await api("setWebhook", { url, secret_token: secret, allowed_updates: ["message"] });
  console.log(`Webhook set: ${url}`);
}

async function forward(update) {
  const response = await fetch(LOCAL, {
    method: "POST",
    headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": secret },
    body: JSON.stringify(update),
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`the local webhook answered ${response.status}`);
}

async function poll() {
  await api("deleteWebhook", {});
  console.log(`Waiting for updates, passing them to ${LOCAL}. Ctrl+C stops.`);
  let offset;
  for (;;) {
    try {
      const updates = await api(
        "getUpdates",
        // my_chat_member: adding the bot to a group already shows the group's id.
        { offset, timeout: POLL_SECONDS, allowed_updates: ["message", "my_chat_member"] },
        (POLL_SECONDS + 10) * 1000,
      );
      for (const update of updates) {
        offset = update.update_id + 1;
        const chat = (update.message ?? update.my_chat_member)?.chat;
        // JSON.stringify: a chat title is somebody's text, not something for the terminal to obey.
        if (chat) console.log(`chat id ${chat.id} ${JSON.stringify(chat.title ?? chat.type)}`);
        try {
          await forward(update);
        } catch (error) {
          console.error(`Not delivered (is the site running?): ${error.message}`);
          await sleep(5000);
        }
      }
    } catch (error) {
      console.error(error.message);
      await sleep(5000);
    }
  }
}

const run = { webhook, poll }[process.argv[2]];
if (!run) stop("Usage: node --env-file=.env.local scripts/telegram.mjs webhook | poll");
if (!token) stop("TELEGRAM_BOT_TOKEN is not set.");
if (!/^[A-Za-z0-9_-]{1,256}$/.test(secret ?? "")) {
  stop("TELEGRAM_WEBHOOK_SECRET must be set: letters, digits, _ and - only.");
}
await run().catch((error) => stop(error.message));
