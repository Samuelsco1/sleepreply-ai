import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { processInboundMessage } from "@/lib/automation/process-inbound";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * TikTok webhook receiver.
 *
 * IMPORTANT:
 * TikTok Business Messaging access and webhook payload/signature requirements
 * vary by approved product and app. This HMAC-SHA256 verifier is only suitable
 * if TikTok's webhook configuration for YOUR app specifies this exact scheme.
 * Confirm the official signature header, canonical signing input, and event
 * schema before production use. Do not treat this generic adapter as proof of
 * TikTok API approval or production readiness.
 */
function verifyTikTokSignature(raw: string, signature: string | null): boolean {
  const secret = process.env.TIKTOK_WEBHOOK_SECRET;
  if (!secret || !signature) return false;

  const supplied = signature.replace(/^sha256=/i, "").trim();
  if (!/^[a-f0-9]{64}$/i.test(supplied)) return false;

  const expectedHex = createHmac("sha256", secret).update(raw).digest("hex");
  const expected = Buffer.from(expectedHex, "hex");
  const received = Buffer.from(supplied, "hex");

  return expected.length === received.length && timingSafeEqual(expected, received);
}

type TikTokWebhookData = {
  text?: string;
  message_text?: string;
  content?: { text?: string };
  sender_id?: string | number;
  from_user_id?: string | number;
  sender?: { id?: string | number; name?: string };
  from?: { id?: string | number; name?: string };
  recipient_id?: string | number;
  to_user_id?: string | number;
  account_id?: string | number;
  message_id?: string | number;
  id?: string | number;
  sender_name?: string;
};

type TikTokWebhookPayload = {
  event?: string;
  event_type?: string;
  type?: string;
  event_id?: string | number;
  data?: TikTokWebhookData;
  message?: TikTokWebhookData;
};

export async function POST(request: NextRequest) {
  const raw = await request.text();
  const signature =
    request.headers.get("x-tiktok-signature") ||
    request.headers.get("TikTok-Signature");

  if (!verifyTikTokSignature(raw, signature)) {
    return NextResponse.json(
      { error: "Invalid TikTok webhook signature or missing secret." },
      { status: 401 }
    );
  }

  let payload: TikTokWebhookPayload;
  try {
    payload = JSON.parse(raw) as TikTokWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  // These field aliases are intentionally defensive. Map them to TikTok's
  // exact approved webhook schema before enabling live messaging.
  const eventType = String(
    payload.event || payload.event_type || payload.type || ""
  ).toLowerCase();

  const data = payload.data || payload.message || (payload as TikTokWebhookData);
  const text = data.text || data.message_text || data.content?.text;
  const senderId =
    data.sender_id || data.from_user_id || data.sender?.id || data.from?.id;
  const accountId =
    data.recipient_id ||
    data.to_user_id ||
    data.account_id ||
    process.env.TIKTOK_ACCOUNT_ID;
  const messageId = data.message_id || data.id || payload.event_id;

  const looksLikeMessageEvent =
    eventType.includes("message") || Boolean(text && senderId && messageId);

  if (
    !looksLikeMessageEvent ||
    typeof text !== "string" ||
    !text.trim() ||
    senderId === undefined ||
    senderId === null ||
    accountId === undefined ||
    accountId === null ||
    messageId === undefined ||
    messageId === null
  ) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const supabase = await createClient();

    await processInboundMessage(supabase, {
      channel: "tiktok",
      accountId: String(accountId),
      recipientId: String(senderId),
      providerMessageId: `tiktok-${String(messageId)}`,
      text: text.trim(),
      customerName: data.sender?.name || data.sender_name || data.from?.name,
    });

    return NextResponse.json({ ok: true, processed: true });
  } catch (error) {
    console.error("TikTok webhook processing error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
