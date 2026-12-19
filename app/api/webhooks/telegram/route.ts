import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { processInboundMessage } from "@/lib/automation/process-inbound";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type TelegramUser = {
  id?: number;
  first_name?: string;
  last_name?: string;
  username?: string;
};

type TelegramChat = {
  id?: number;
  type?: string;
};

type TelegramMessage = {
  message_id?: number;
  date?: number;
  text?: string;
  chat?: TelegramChat;
  from?: TelegramUser;
};

type TelegramUpdate = {
  update_id?: number;
  message?: TelegramMessage;
  edited_message?: TelegramMessage;
};

export async function POST(request: NextRequest) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  const received = request.headers.get("x-telegram-bot-api-secret-token");

  if (!expected || received !== expected) {
    return NextResponse.json(
      { error: "Invalid Telegram webhook secret." },
      { status: 401 }
    );
  }

  const update = (await request.json().catch(() => null)) as TelegramUpdate | null;
  if (!update) {
    return NextResponse.json({ error: "Invalid Telegram update payload." }, { status: 400 });
  }

  // Process regular and edited text messages. Ignore channel posts, callbacks,
  // media-only updates, and other update types until their handlers are added.
  const message = update.message || update.edited_message;
  const text = message?.text?.trim();
  const chatId = message?.chat?.id;
  const updateId = update.update_id;

  if (
    !message ||
    typeof text !== "string" ||
    !text ||
    typeof chatId !== "number" ||
    typeof updateId !== "number"
  ) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const supabase = await createClient();

    // This is used to identify the Telegram bot connection in the current
    // starter schema. Keep the bot token in server-side environment variables.
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
      console.error("Telegram webhook: TELEGRAM_BOT_TOKEN is not configured.");
      return NextResponse.json(
        { error: "Missing TELEGRAM_BOT_TOKEN." },
        { status: 500 }
      );
    }

    const sender = message.from;
    const customerName =
      [sender?.first_name, sender?.last_name].filter(Boolean).join(" ") ||
      sender?.username ||
      (sender?.id ? String(sender.id) : undefined);

    await processInboundMessage(supabase, {
      channel: "telegram",
      accountId: botToken,
      recipientId: String(chatId),
      providerMessageId: `telegram-update-${updateId}`,
      text,
      customerName,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Telegram webhook processing error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
