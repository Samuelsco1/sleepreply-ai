import "server-only";

import { generateCustomerReply } from "@/lib/ai/reply-engine";
import { getChannelAccessToken } from "@/lib/security/get-channel-access-token";
import { sendSocialMessage } from "@/lib/social/send";
import type { SocialChannel } from "@/lib/social/types";

export type InboundMessage = {
  channel: "whatsapp" | "instagram" | "facebook" | "telegram" | "twitter" | "tiktok";
  accountId: string;
  recipientId: string;
  providerMessageId: string;
  /** Text, caption, or a readable fallback describing the inbound content. */
  text: string;
  customerName?: string;
  /** Provider message type, e.g. text, image, audio, video, document, sticker, location. */
  messageType?: string;
  /** Media/interactive metadata from the provider. URLs/IDs are not necessarily downloadable without provider auth. */
  media?: Record<string, unknown> | null;
  /** Original provider message payload for downstream media handling/audit. */
  rawMessage?: Record<string, unknown>;
};

type DbError = { code?: string; message?: string } | null;

function throwIfError(error: DbError, action: string): void {
  if (error) throw new Error(`${action}: ${error.message || "Database operation failed."}`);
}

/** Invoke only after webhook signature/secret verification, using a trusted server-side Supabase client. */
export async function processInboundMessage(
  supabase: any,
  event: InboundMessage
): Promise<Record<string, unknown>> {
  const text = event.text?.trim();
  const providerMessageId = event.providerMessageId?.trim();
  const accountId = event.accountId?.trim();
  const recipientId = event.recipientId?.trim();

  if (!providerMessageId || !accountId || !recipientId || (!text && !event.media)) {
    return { ignored: true, reason: "Missing message content or provider identifiers." };
  }

  if (event.channel === "tiktok") {
    return { ignored: true, reason: "TikTok messaging is not enabled until its approved official messaging API is verified." };
  }

  const contentText = text || `[Customer sent ${event.messageType || "a message"}]`;

  const { data: channel, error: channelError } = await supabase
    .from("connected_channels")
    .select("id,workspace_id,channel,channel_account_id,access_token_encrypted,is_connected,is_enabled,token_expires_at,provider_metadata")
    .eq("channel", event.channel)
    .eq("channel_account_id", accountId)
    .eq("is_connected", true)
    .eq("is_enabled", true)
    .maybeSingle();

  throwIfError(channelError, "Could not look up connected channel");
  if (!channel?.workspace_id) throw new Error("No enabled connected channel matches this webhook account.");
  if (channel.token_expires_at && new Date(channel.token_expires_at).getTime() <= Date.now()) {
    throw new Error("Connected channel access token has expired. Reconnect or refresh the account first.");
  }

  const { data: duplicate, error: duplicateError } = await supabase.from("messages").select("id")
    .eq("workspace_id", channel.workspace_id).eq("provider_event_id", providerMessageId).maybeSingle();
  throwIfError(duplicateError, "Could not check duplicate inbound message");
  if (duplicate) return { duplicate: true };

  let { data: customer, error: customerLookupError } = await supabase.from("customers").select("*")
    .eq("workspace_id", channel.workspace_id).eq("channel", event.channel)
    .eq("external_customer_id", recipientId).maybeSingle();
  throwIfError(customerLookupError, "Could not look up customer");

  if (!customer) {
    const created = await supabase.from("customers").insert({
      workspace_id: channel.workspace_id, external_customer_id: recipientId,
      full_name: event.customerName?.trim() || null, channel: event.channel,
    }).select("*").single();
    if (created.error?.code === "23505") {
      const retry = await supabase.from("customers").select("*").eq("workspace_id", channel.workspace_id)
        .eq("channel", event.channel).eq("external_customer_id", recipientId).maybeSingle();
      throwIfError(retry.error, "Could not re-fetch concurrently created customer");
      customer = retry.data;
    } else {
      throwIfError(created.error, "Could not create customer");
      customer = created.data;
    }
  } else if (event.customerName?.trim() && !customer.full_name) {
    const update = await supabase.from("customers").update({ full_name: event.customerName.trim() })
      .eq("id", customer.id).eq("workspace_id", channel.workspace_id);
    throwIfError(update.error, "Could not update customer name");
  }
  if (!customer) throw new Error("Customer could not be resolved.");

  const conversationLookup = await supabase.from("conversations").select("*")
    .eq("workspace_id", channel.workspace_id).eq("customer_id", customer.id).eq("channel", event.channel)
    .neq("status", "closed").order("created_at", { ascending: false }).limit(1).maybeSingle();
  throwIfError(conversationLookup.error, "Could not look up conversation");
  let conversation = conversationLookup.data;
  if (!conversation) {
    const created = await supabase.from("conversations").insert({
      workspace_id: channel.workspace_id, customer_id: customer.id, channel: event.channel,
      status: "open", ai_enabled: true, human_takeover: false,
    }).select("*").single();
    throwIfError(created.error, "Could not create conversation");
    conversation = created.data;
  }
  if (!conversation) throw new Error("Conversation could not be resolved.");

  // Store a readable summary in message_text and full provider content in provider_payload
  // when that column is present in the deployed schema. If not, fall back to message_text.
  const inboundPayload = {
    type: event.messageType || "text",
    media: event.media || null,
    raw: event.rawMessage || null,
  };

  let inbound = await supabase.from("messages").insert({
    workspace_id: channel.workspace_id, conversation_id: conversation.id,
    external_message_id: providerMessageId, provider_event_id: providerMessageId,
    sender_type: "customer", message_text: contentText, delivery_status: "received",
    ai_generated: false, provider_payload: inboundPayload,
  });

  // Backward compatibility if provider_payload has not been added to this database yet.
  if (inbound.error && /provider_payload|column/i.test(inbound.error.message || "")) {
    inbound = await supabase.from("messages").insert({
      workspace_id: channel.workspace_id, conversation_id: conversation.id,
      external_message_id: providerMessageId, provider_event_id: providerMessageId,
      sender_type: "customer", message_text: contentText, delivery_status: "received",
      ai_generated: false,
    });
  }

  if (inbound.error?.code === "23505") return { duplicate: true };
  throwIfError(inbound.error, "Could not save inbound message");

  const activity = await supabase.from("conversations").update({ last_message_at: new Date().toISOString() })
    .eq("id", conversation.id).eq("workspace_id", channel.workspace_id);
  throwIfError(activity.error, "Could not update conversation activity");

  if (!conversation.ai_enabled || conversation.human_takeover) {
    return { saved: true, automationPaused: true, conversationId: conversation.id };
  }

  const settingsResult = await supabase.from("ai_settings").select("*").eq("workspace_id", channel.workspace_id).maybeSingle();
  throwIfError(settingsResult.error, "Could not load AI settings");
  const settings = settingsResult.data;
  if (!settings || settings.ai_mode !== "full_auto") return { saved: true, suggestionsOnly: true, conversationId: conversation.id };

  const knowledgeResult = await supabase.from("business_knowledge").select("title,content")
    .eq("workspace_id", channel.workspace_id).eq("active", true).limit(100);
  throwIfError(knowledgeResult.error, "Could not load business knowledge");

  const historyResult = await supabase.from("messages").select("sender_type,message_text")
    .eq("workspace_id", channel.workspace_id).eq("conversation_id", conversation.id)
    .order("created_at", { ascending: true }).limit(22);
  throwIfError(historyResult.error, "Could not load conversation history");
  const history = (historyResult.data || []).slice(0, -1).map((m: { sender_type: string; message_text: string }) => {
    if (m.sender_type === "customer") return { role: "user" as const, content: m.message_text };
    if (m.sender_type === "ai" || m.sender_type === "agent") return { role: "assistant" as const, content: m.message_text };
    return null;
  }).filter((m: { role: "user" | "assistant"; content: string } | null): m is { role: "user" | "assistant"; content: string } => m !== null);

  // This current reply-engine interface receives text only. Media messages are represented
  // with a type-aware prompt; true image/audio/document understanding needs media download,
  // secure temporary storage and a multimodal provider adapter in reply-engine.
  const customerMessage = event.media
    ? `${contentText}\n\nMessage type: ${event.messageType || "attachment"}\nAttachment metadata: ${JSON.stringify(event.media)}`
    : contentText;

  const ai = await generateCustomerReply({
    businessName: settings.business_name || "Business", businessDescription: settings.business_description || "",
    brandVoice: settings.brand_voice || "Friendly, professional and natural",
    systemInstructions: settings.system_instructions || "",
    businessKnowledge: (knowledgeResult.data || []).map((k: { title: string; content: string }) => `${k.title}: ${k.content}`),
    conversationHistory: history, customerMessage,
  });

  if (ai.shouldEscalate) {
    const update = await supabase.from("conversations").update({ status: "needs_human", ai_enabled: false, human_takeover: true })
      .eq("id", conversation.id).eq("workspace_id", channel.workspace_id);
    throwIfError(update.error, "Could not mark conversation for human handover");
    const notice = await supabase.from("messages").insert({
      workspace_id: channel.workspace_id, conversation_id: conversation.id, sender_type: "system",
      message_text: `Human handover requested: ${ai.escalationReason || "AI flagged this conversation for review."}`,
      delivery_status: "received", ai_generated: false,
    });
    throwIfError(notice.error, "Could not save handover notice");
    return { saved: true, escalated: true, reason: ai.escalationReason, conversationId: conversation.id };
  }

  const replyText = ai.reply?.trim();
  if (!replyText) return { saved: true, noReply: true, conversationId: conversation.id };
  const replyRow = await supabase.from("messages").insert({
    workspace_id: channel.workspace_id, conversation_id: conversation.id, sender_type: "ai",
    message_text: replyText, delivery_status: "queued", ai_generated: true,
  }).select("id").single();
  throwIfError(replyRow.error, "Could not save outgoing AI reply");
  if (!replyRow.data?.id) throw new Error("Outgoing AI reply record was not created.");

  const decryptedToken = getChannelAccessToken(channel.access_token_encrypted);
  const senderAccountId = event.channel === "telegram" ? decryptedToken : channel.channel_account_id;
  try {
    const sent = await sendSocialMessage({
      channel: event.channel as SocialChannel, recipientId, externalAccountId: senderAccountId,
      accessToken: decryptedToken, text: replyText,
    });
    const statusUpdate = await supabase.from("messages").update({
      delivery_status: "sent", external_message_id: sent.providerMessageId || null,
    }).eq("id", replyRow.data.id).eq("workspace_id", channel.workspace_id);
    if (statusUpdate.error) {
      throw new Error("Provider accepted reply, but database status update failed. Check provider logs before retrying.");
    }
    const conversationUpdate = await supabase.from("conversations").update({ last_message_at: new Date().toISOString() })
      .eq("id", conversation.id).eq("workspace_id", channel.workspace_id);
    throwIfError(conversationUpdate.error, "Could not update conversation after reply");
    return { saved: true, sent: true, providerMessageId: sent.providerMessageId, conversationId: conversation.id };
  } catch (error) {
    if (error instanceof Error && /rejected the send request|Telegram rejected/i.test(error.message)) {
      const failed = await supabase.from("messages").update({ delivery_status: "failed" })
        .eq("id", replyRow.data.id).eq("workspace_id", channel.workspace_id);
      throwIfError(failed.error, "Could not mark rejected reply as failed");
    }
    throw error;
  }
}
