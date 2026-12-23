import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { processInboundMessage } from "@/lib/automation/process-inbound";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_WEBHOOK_BODY_SIZE = 2 * 1024 * 1024;

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN;

  if (
    verifyToken &&
    params.get("hub.mode") === "subscribe" &&
    params.get("hub.verify_token") === verifyToken
  ) {
    return new NextResponse(params.get("hub.challenge") || "", {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json({ error: "Webhook verification failed." }, { status: 403 });
}

function validSignature(raw: string, signature: string | null): boolean {
  const secret = process.env.META_APP_SECRET;
  if (!secret || !signature?.startsWith("sha256=")) return false;

  const hex = signature.slice(7);
  if (!/^[a-fA-F0-9]{64}$/.test(hex)) return false;

  const expected = createHmac("sha256", secret).update(raw).digest();
  const received = Buffer.from(hex, "hex");

  return received.length === expected.length && timingSafeEqual(expected, received);
}

type WhatsAppMedia = {
  id?: string;
  mime_type?: string;
  sha256?: string;
  caption?: string;
  filename?: string;
};

type WhatsAppMessage = {
  id?: string;
  from?: string;
  timestamp?: string;
  type?: string;
  text?: { body?: string };
  image?: WhatsAppMedia;
  audio?: WhatsAppMedia;
  video?: WhatsAppMedia;
  document?: WhatsAppMedia;
  sticker?: WhatsAppMedia;
  location?: {
    latitude?: number;
    longitude?: number;
    name?: string;
    address?: string;
    url?: string;
  };
  contacts?: unknown[];
  interactive?: {
    type?: string;
    button_reply?: { id?: string; title?: string };
    list_reply?: { id?: string; title?: string; description?: string };
  };
  button?: { text?: string; payload?: string };
  reaction?: { message_id?: string; emoji?: string };
  order?: { catalog_id?: string; product_items?: unknown[] };
  system?: { body?: string; type?: string };
  errors?: unknown[];
  [key: string]: unknown;
};

type MetaContact = {
  wa_id?: string;
  profile?: { name?: string };
};

type MetaChangeValue = {
  metadata?: { phone_number_id?: string; display_phone_number?: string };
  contacts?: MetaContact[];
  messages?: WhatsAppMessage[];
  statuses?: unknown[];
};

type MetaMessagingEvent = {
  sender?: { id?: string };
  recipient?: { id?: string };
  timestamp?: string;
  message?: {
    mid?: string;
    text?: string;
    is_echo?: boolean;
    attachments?: Array<{
      type?: string;
      payload?: { url?: string; sticker_id?: string; [key: string]: unknown };
    }>;
    quick_reply?: { payload?: string };
    reply_to?: { mid?: string };
    [key: string]: unknown;
  };
  postback?: { title?: string; payload?: string };
  referral?: unknown;
};

type MetaEntry = {
  id?: string;
  changes?: Array<{ value?: MetaChangeValue; field?: string }>;
  messaging?: MetaMessagingEvent[];
};

type MetaWebhookPayload = {
  object?: string;
  entry?: MetaEntry[];
};

type InboundJob = {
  channel: "whatsapp" | "instagram" | "facebook";
  accountId: string;
  recipientId: string;
  providerMessageId: string;
  text: string;
  customerName?: string;
  messageType: string;
  media?: Record<string, unknown> | null;
  rawMessage?: Record<string, unknown>;
};

function whatsappMessageText(message: WhatsAppMessage): string {
  switch (message.type) {
    case "text":
      return message.text?.body?.trim() || "";
    case "image":
      return message.image?.caption?.trim() || "[Customer sent an image]";
    case "audio":
      return "[Customer sent an audio or voice message]";
    case "video":
      return message.video?.caption?.trim() || "[Customer sent a video]";
    case "document":
      return message.document?.caption?.trim() ||
        `[Customer sent a document${message.document?.filename ? `: ${message.document.filename}` : ""}]`;
    case "sticker":
      return "[Customer sent a sticker]";
    case "location":
      return `[Customer shared a location${message.location?.name ? `: ${message.location.name}` : ""}${message.location?.address ? `, ${message.location.address}` : ""}${typeof message.location?.latitude === "number" && typeof message.location?.longitude === "number" ? ` (${message.location.latitude}, ${message.location.longitude})` : ""}]`;
    case "contacts":
      return "[Customer shared contact information]";
    case "interactive":
      return message.interactive?.button_reply?.title ||
        message.interactive?.list_reply?.title ||
        "[Customer sent an interactive reply]";
    case "button":
      return message.button?.text || message.button?.payload || "[Customer clicked a button]";
    case "reaction":
      return message.reaction?.emoji
        ? `[Customer reacted with ${message.reaction.emoji}]`
        : "[Customer sent a reaction]";
    case "order":
      return "[Customer sent a product order]";
    case "system":
      return message.system?.body || "[WhatsApp system message]";
    default:
      return `[Customer sent a ${message.type || "non-text"} message]`;
  }
}

function whatsappMedia(message: WhatsAppMessage): Record<string, unknown> | null {
  const mediaType = message.type;
  if (!mediaType) return null;

  const candidate =
    mediaType === "image" ? message.image :
    mediaType === "audio" ? message.audio :
    mediaType === "video" ? message.video :
    mediaType === "document" ? message.document :
    mediaType === "sticker" ? message.sticker :
    mediaType === "location" ? message.location :
    mediaType === "contacts" ? { contacts: message.contacts } :
    mediaType === "interactive" ? message.interactive :
    mediaType === "button" ? message.button :
    mediaType === "reaction" ? message.reaction :
    mediaType === "order" ? message.order :
    null;

  return candidate ? { type: mediaType, ...candidate } as Record<string, unknown> : null;
}

function extractInboundMessages(payload: MetaWebhookPayload): InboundJob[] {
  const jobs: InboundJob[] = [];

  for (const entry of payload.entry || []) {
    // WhatsApp Cloud API messages and media arrive in changes[].value.messages.
    for (const change of entry.changes || []) {
      if (change.field !== "messages") continue;

      const value = change.value || {};
      const accountId = value.metadata?.phone_number_id;
      if (!accountId) continue;

      for (const message of value.messages || []) {
        if (!message.from || !message.id || !message.type) continue;

        const contact = (value.contacts || []).find((c) => c.wa_id === message.from);
        const text = whatsappMessageText(message);
        if (!text) continue;

        jobs.push({
          channel: "whatsapp",
          accountId: String(accountId),
          recipientId: String(message.from),
          providerMessageId: String(message.id),
          text,
          customerName: contact?.profile?.name,
          messageType: message.type,
          media: whatsappMedia(message),
          rawMessage: message as Record<string, unknown>,
        });
      }
    }

    // Instagram and Facebook Messenger message events.
    if (payload.object === "instagram" || payload.object === "page") {
      const accountId = String(entry.id || "");
      if (!accountId) continue;

      const channel = payload.object === "instagram" ? "instagram" : "facebook";

      for (const event of entry.messaging || []) {
        const message = event.message;
        if (message?.is_echo || !event.sender?.id || !message?.mid) continue;

        const attachments = message.attachments || [];
        const text = message.text?.trim() ||
          (attachments.length
            ? `[Customer sent ${attachments.map((a) => a.type || "an attachment").join(", ")} attachment${attachments.length > 1 ? "s" : ""}]`
            : event.postback?.title || event.postback?.payload || "");

        if (!text) continue;

        jobs.push({
          channel,
          accountId,
          recipientId: String(event.sender.id),
          providerMessageId: String(message.mid),
          text,
          messageType: attachments.length ? "attachment" : "text",
          media: attachments.length ? { attachments } : null,
          rawMessage: message as Record<string, unknown>,
        });
      }
    }
  }

  return jobs;
}

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_WEBHOOK_BODY_SIZE) {
    return NextResponse.json({ error: "Webhook payload too large." }, { status: 413 });
  }

  const raw = await request.text();
  if (Buffer.byteLength(raw, "utf8") > MAX_WEBHOOK_BODY_SIZE) {
    return NextResponse.json({ error: "Webhook payload too large." }, { status: 413 });
  }

  if (!validSignature(raw, request.headers.get("x-hub-signature-256"))) {
    console.error("Meta webhook rejected: invalid signature.");
    return NextResponse.json({ error: "Invalid Meta webhook signature." }, { status: 401 });
  }

  let payload: MetaWebhookPayload;
  try {
    payload = JSON.parse(raw) as MetaWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!Array.isArray(payload.entry)) {
    return NextResponse.json({ received: 0, processed: 0, failed: 0 });
  }

  try {
    const supabase = await createClient();
    const jobs = extractInboundMessages(payload);

    if (!jobs.length) {
      return NextResponse.json({ received: 0, processed: 0, failed: 0 });
    }

    const results = await Promise.allSettled(
      jobs.map((job) => processInboundMessage(supabase, job))
    );

    const failed = results.filter((result) => result.status === "rejected");
    if (failed.length) {
      console.error(
        "Meta inbound processing failures:",
        failed.map((result) => result.status === "rejected" ? String(result.reason) : "")
      );
    }

    return NextResponse.json({
      received: jobs.length,
      processed: results.length - failed.length,
      failed: failed.length,
    });
  } catch (error) {
    console.error("Meta webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
