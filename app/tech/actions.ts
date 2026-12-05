"use server";

import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { telegramBotUsername } from "@/lib/env";
import type { FormState } from "@/lib/forms";
import { az } from "@/lib/i18n/az";
import { createConnectCode } from "@/lib/notifications/connect";

/** Opens the bot with a one-time code for the signed-in user. */
export async function connectTelegram(): Promise<FormState> {
  const user = await requirePermission("tickets.work");
  const bot = telegramBotUsername();
  if (!bot) return { error: az.common.failed };
  let code: string;
  try {
    code = await createConnectCode(user.id);
  } catch (error) {
    console.error("Could not start connecting Telegram:", error);
    return { error: az.common.failed };
  }
  redirect(`https://t.me/${encodeURIComponent(bot)}?start=${code}`);
}
