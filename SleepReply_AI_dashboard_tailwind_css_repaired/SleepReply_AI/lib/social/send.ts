import "server-only";

import type { SendMessageInput, SendMessageResult } from "./types";
import { SocialApiError } from "./types";

const META_GRAPH_VERSION = process.env.META_GRAPH_API_VERSION || "v27.0";
const REQUEST_TIMEOUT_MS = 25_000;
const MAX_TEXT_LENGTH = 4_000;

type JsonObject = Record<string, unknown>;

async function readJson(response: Response): Promise<JsonObject> {
  return (await response.json().catch(() => ({}))) as JsonObject;
}

function requireValue(value: string, label: string): string {
  const trimmed = value?.trim();

  if (!trimmed) {
    throw new Error(`${label} is required.`);
  }

  return trimmed;
}

async function postJson(
  url: string,
  body: unknown,
  token: string,
  extraHeaders: Record<string, string> = {}
): Promise<JsonObject> {
  let response: Response;

  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...extraHeaders,
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error(
        "Social provider request timed out. Delivery status is unknown."
      );
    }

    throw new Error("Unable to reach the social messaging provider.");
  }

  const json = await readJson(response);

  if (!response.ok) {
    throw new SocialApiError(
      `Social provider rejected the send request (${response.status}).`,
      response.status,
      json
    );
  }

  return json;
}

function requireProviderMessageId(
  value: unknown,
  provider: string
): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(
      `${provider} accepted the request but returned no message ID.`
    );
  }

  return value.trim();
}

export async function sendSocialMessage(
  input: SendMessageInput
): Promise<SendMessageResult> {
  const text = requireValue(input.text, "Message text");
  const accessToken = requireValue(input.accessToken, "Access token");

  if (text.length > MAX_TEXT_LENGTH) {
    throw new Error(`Message exceeds ${MAX_TEXT_LENGTH} characters.`);
  }

  const apiVersion = input.apiVersion || META_GRAPH_VERSION;

  switch (input.channel) {
    case "whatsapp": {
      const phoneNumberId = requireValue(
        input.externalAccountId,
        "WhatsApp Business phone-number ID"
      );

      const recipient = requireValue(
        input.recipientId,
        "Recipient phone number"
      );

      const result = await postJson(
        `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(
          phoneNumberId
        )}/messages`,
        {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: recipient,
          type: "text",
          text: {
            preview_url: false,
            body: text,
          },
        },
        accessToken
      );

      const messages = Array.isArray(result.messages)
        ? (result.messages as JsonObject[])
        : [];

      return {
        providerMessageId: requireProviderMessageId(
          messages[0]?.id,
          "WhatsApp"
        ),
        providerResponse: result,
      };
    }

    case "instagram": {
      const instagramAccountId = requireValue(
        input.externalAccountId,
        "Instagram professional account ID"
      );

      const recipient = requireValue(
        input.recipientId,
        "Instagram recipient ID"
      );

      const result = await postJson(
        `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(
          instagramAccountId
        )}/messages`,
        {
          recipient: {
            id: recipient,
          },
          message: {
            text,
          },
        },
        accessToken
      );

      return {
        providerMessageId: requireProviderMessageId(
          result.message_id,
          "Instagram"
        ),
        providerResponse: result,
      };
    }

    case "facebook": {
      const pageId = requireValue(
        input.externalAccountId,
        "Facebook Page ID"
      );

      const recipient = requireValue(
        input.recipientId,
        "Facebook PSID"
      );

      const result = await postJson(
        `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(
          pageId
        )}/messages`,
        {
          recipient: {
            id: recipient,
          },
          messaging_type: "RESPONSE",
          message: {
            text,
          },
        },
        accessToken
      );

      return {
        providerMessageId: requireProviderMessageId(
          result.message_id,
          "Facebook Messenger"
        ),
        providerResponse: result,
      };
    }

    case "telegram": {
      const botToken = requireValue(
        input.externalAccountId,
        "Telegram bot token"
      );

      const chatId = requireValue(
        input.recipientId,
        "Telegram chat ID"
      );

      let response: Response;

      try {
        response = await fetch(
          `https://api.telegram.org/bot${botToken}/sendMessage`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              chat_id: chatId,
              text,
            }),
            cache: "no-store",
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          }
        );
      } catch (error) {
        if (error instanceof Error && error.name === "TimeoutError") {
          throw new Error(
            "Telegram request timed out. Delivery status is unknown."
          );
        }

        throw new Error("Unable to reach Telegram.");
      }

      const json = await readJson(response);

      if (!response.ok || json.ok !== true) {
        throw new SocialApiError(
          `Telegram rejected the send request (${response.status}).`,
          response.status,
          json
        );
      }

      const telegramResult = json.result as JsonObject | undefined;

      return {
        providerMessageId: requireProviderMessageId(
          telegramResult?.message_id != null
            ? String(telegramResult.message_id)
            : undefined,
          "Telegram"
        ),
        providerResponse: json,
      };
    }

    case "twitter": {
      const recipientId = requireValue(
        input.recipientId,
        "X recipient user ID"
      );

      const result = await postJson(
        `https://api.x.com/2/dm_conversations/with/${encodeURIComponent(
          recipientId
        )}/messages`,
        {
          text,
        },
        accessToken
      );

      const data = result.data as JsonObject | undefined;

      return {
        providerMessageId: requireProviderMessageId(
          data?.dm_event_id ?? data?.id,
          "X"
        ),
        providerResponse: result,
      };
    }

    case "tiktok":
      throw new Error(
        "TikTok messaging is not enabled. An approved TikTok product, " +
          "official API endpoint, credentials, and permissions are required."
      );

    default: {
      const unsupported: never = input.channel;

      throw new Error(`Unsupported social channel: ${unsupported}`);
    }
  }
}