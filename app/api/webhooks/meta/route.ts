import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { processInboundMessage } from "@/lib/automation/process-inbound";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN;

  if (
    verifyToken &&
    params.get("hub.mode") === "subscribe" &&
    params.get("hub.verify_token") === verifyToken
  ) {
    return new NextResponse(params.get("hub.challenge") || "", { status: 200 });
  }

  return NextResponse.json({ error: "Webhook verification failed." }, { status: 403 });
}

function validSignature(raw: string, signature: string | null): boolean {
  const secret = process.env.META_APP_SECRET;
  if (!secret || !signature?.startsWith("sha256=")) return false;

  const expected = Buffer.from(
    "sha256=" + createHmac("sha256", secret).update(raw).digest("hex"),
    "utf8"
  );
  const received = Buffer.from(signature, "utf8");

  return expected.length === received.length && timingSafeEqual(expected, received);
}

type MetaContact = {
  wa_id?: string;
  profile?: { name?: string };
};

type MetaTextMessage = {
  id?: string;
  from?: string;
  type?: string;
  text?: { body?: string };
};

type MetaChangeValue = {
  metadata?: { phone_number_id?: string };
  contacts?: MetaContact[];
  messages?: MetaTextMessage[];
};

type MetaMessagingEvent = {
  sender?: { id?: string };
  recipient?: { id?: string };
  message?: { mid?: string; text?: string; is_echo?: boolean };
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

export async function POST(request: NextRequest) {
  const raw = await request.text();

  if (!validSignature(raw, request.headers.get("x-hub-signature-256"))) {
    return NextResponse.json({ error: "Invalid Meta webhook signature." }, { status: 401 });
  }

  let payload: MetaWebhookPayload;
  try {
    payload = JSON.parse(raw) as MetaWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const jobs: Promise<unknown>[] = [];

    for (const entry of payload.entry || []) {
      // WhatsApp Cloud API events arrive under entry.changes[].value.
      for (const change of entry.changes || []) {
        const value = change.value || {};
        const accountId = value.metadata?.phone_number_id;
        const contacts = value.contacts || [];

        for (const message of value.messages || []) {
          if (
            message.type !== "text" ||
            !message.text?.body ||
            !message.from ||
            !message.id ||
            !accountId
          ) {
            continue;
          }

          const contact = contacts.find((c) => c.wa_id === message.from);

          jobs.push(
            processInboundMessage(supabase, {
              channel: "whatsapp",
              accountId: String(accountId),
              recipientId: String(message.from),
              providerMessageId: String(message.id),
              text: String(message.text.body),
              customerName: contact?.profile?.name,
            })
          );
        }
      }

      // Instagram and Facebook Messenger use entry.messaging[].
      // payload.object distinguishes Instagram from Facebook Page events.
      if (payload.object === "instagram" || payload.object === "page") {
        const accountId = String(entry.id || "");
        const channel = payload.object === "instagram" ? "instagram" : "facebook";

        for (const event of entry.messaging || []) {
          if (
            event.message?.is_echo ||
            !event.message?.text ||
            !event.sender?.id ||
            !event.message?.mid ||
            !accountId
          ) {
            continue;
          }

          jobs.push(
            processInboundMessage(supabase, {
              channel,
              accountId,
              recipientId: String(event.sender.id),
              providerMessageId: String(event.message.mid),
              text: String(event.message.text),
            })
          );
        }
      }
    }

    const results = await Promise.allSettled(jobs);
    const failed = results.filter((result) => result.status === "rejected");

    if (failed.length) {
      console.error(
        "Meta inbound processing failures:",
        failed.map((result) =>
          result.status === "rejected" ? String(result.reason) : ""
        )
      );
    }

    // A 200 response avoids repeated provider deliveries. For production,
    // use a durable queue and persist/retry failed processing jobs.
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
