import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { processInboundMessage } from "@/lib/automation/process-inbound";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * X webhook receiver scaffold.
 *
 * Confirm that your X developer product supports the DM event subscription,
 * CRC challenge, signature header, and payload format used by this route.
 * X API products and webhook schemas/permissions can vary; do not deploy this
 * as production-ready until verified against your approved X app's docs.
 */

export async function GET(request: NextRequest) {
  const crcToken = request.nextUrl.searchParams.get("crc_token");
  const secret = process.env.X_CONSUMER_SECRET;

  if (!crcToken || !secret) {
    return NextResponse.json(
      { error: "X CRC verification is not configured." },
      { status: 400 }
    );
  }

  const crc = createHmac("sha256", secret).update(crcToken).digest("base64");
  return NextResponse.json({ response_token: `sha256=${crc}` });
}

function verifyXSignature(raw: string, signature: string | null): boolean {
  const secret = process.env.X_CONSUMER_SECRET;
  if (!secret || !signature || !signature.startsWith("sha256=")) return false;

  const expected = Buffer.from(
    `sha256=${createHmac("sha256", secret).update(raw).digest("base64")}`,
    "utf8"
  );
  const received = Buffer.from(signature, "utf8");

  return expected.length === received.length && timingSafeEqual(expected, received);
}

type XDirectMessageEvent = {
  type?: string;
  id?: string | number;
  message_create?: {
    sender_id?: string | number;
    target?: { recipient_id?: string | number };
    id?: string | number;
    message_data?: { text?: string };
  };
};

type XActivityPayload = {
  sender_id?: string | number;
  sender?: { id?: string | number; name?: string };
  from_user_id?: string | number;
  text?: string;
  message_text?: string;
  message?: { text?: string };
  id?: string | number;
  message_id?: string | number;
};

type XWebhookPayload = {
  for_user_id?: string | number;
  direct_message_events?: XDirectMessageEvent[];
  data?: {
    event_type?: string;
    event_uuid?: string | number;
    filter?: { user_id?: string | number };
    payload?: XActivityPayload;
  };
};

type InboundEvent = {
  accountId: string;
  recipientId: string;
  id: string;
  text: string;
  name?: string;
};

export async function POST(request: NextRequest) {
  const raw = await request.text();

  if (
    !verifyXSignature(
      raw,
      request.headers.get("x-twitter-webhooks-signature")
    )
  ) {
    return NextResponse.json(
      { error: "Invalid X webhook signature." },
      { status: 401 }
    );
  }

  let payload: XWebhookPayload;
  try {
    payload = JSON.parse(raw) as XWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const events: InboundEvent[] = [];
  const configuredOwner = process.env.X_ACCOUNT_USER_ID;

  // Legacy-style direct_message_events adapter.
  for (const dm of payload.direct_message_events || []) {
    if (dm.type !== "message_create") continue;

    const msg = dm.message_create || {};
    const sender = String(msg.sender_id ?? "");
    const target = String(msg.target?.recipient_id ?? "");
    const owner = String(payload.for_user_id ?? configuredOwner ?? "");
    const text = msg.message_data?.text;
    const id = dm.id ?? msg.id;

    // Only incoming messages addressed to this account should trigger AI.
    if (
      owner &&
      sender &&
      target &&
      sender !== owner &&
      target === owner &&
      typeof text === "string" &&
      text.trim() &&
      id !== undefined &&
      id !== null
    ) {
      events.push({
        accountId: owner,
        recipientId: sender,
        id: String(id),
        text: text.trim(),
      });
    }
  }

  // Normalized Activity API event envelope adapter. Map this to the exact
  // payload emitted by the X product enabled for your app.
  const activity = payload.data;
  const eventType = String(activity?.event_type ?? "").toLowerCase();
  const p = activity?.payload;
  if (activity && p && ["dm.received", "chat.received"].includes(eventType)) {
    const owner = String(
      activity.filter?.user_id ?? payload.for_user_id ?? configuredOwner ?? ""
    );
    const sender = String(p.sender_id ?? p.sender?.id ?? p.from_user_id ?? "");
    const id = activity.event_uuid ?? p.id ?? p.message_id;
    const text = p.text ?? p.message_text ?? p.message?.text;

    if (
      owner &&
      sender &&
      sender !== owner &&
      typeof text === "string" &&
      text.trim() &&
      id !== undefined &&
      id !== null
    ) {
      events.push({
        accountId: owner,
        recipientId: sender,
        id: String(id),
        text: text.trim(),
        name: p.sender?.name,
      });
    }
  }

  if (!events.length) {
    return NextResponse.json({ received: 0, ignored: true });
  }

  try {
    const supabase = await createClient();
    const results = await Promise.allSettled(
      events.map((event) =>
        processInboundMessage(supabase, {
          channel: "twitter",
          accountId: event.accountId,
          recipientId: event.recipientId,
          providerMessageId: `x-${event.id}`,
          text: event.text,
          customerName: event.name,
        })
      )
    );

    const failed = results.filter(
      (result): result is PromiseRejectedResult => result.status === "rejected"
    );

    if (failed.length) {
      console.error(
        "X inbound processing failures:",
        failed.map((result) => String(result.reason))
      );
    }

    return NextResponse.json({
      received: events.length,
      processed: results.length - failed.length,
      failed: failed.length,
    });
  } catch (error) {
    console.error("X webhook processing error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
