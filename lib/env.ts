// NEXT_PUBLIC_* must be referenced literally so Next.js can inline them.
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export const supabaseUrl = () =>
  required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);

export const supabasePublishableKey = () =>
  required(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );

export const supabaseServiceRoleKey = () =>
  required("SUPABASE_SERVICE_ROLE_KEY", process.env.SUPABASE_SERVICE_ROLE_KEY);

/** Public address of the site, printed into QR codes. Undefined until it is set. */
export const appUrl = () => process.env.APP_URL || undefined;

// Notifications. All optional: without them the site works and messages wait in the outbox.
export const telegramBotToken = () => process.env.TELEGRAM_BOT_TOKEN || undefined;
/** Without "@"; used in the link that connects a technician to the bot. */
export const telegramBotUsername = () => process.env.TELEGRAM_BOT_USERNAME || undefined;
/** The group of the admins, told about every new request. */
export const telegramAdminChatId = () => process.env.TELEGRAM_ADMIN_CHAT_ID || undefined;
/** Telegram sends it back with every webhook call. */
export const telegramWebhookSecret = () => process.env.TELEGRAM_WEBHOOK_SECRET || undefined;
/** Protects the route that retries unsent messages. */
export const cronSecret = () => process.env.CRON_SECRET || undefined;
