import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/inbox/conversations/[id]/messages
 * Returns saved message history for a conversation owned by the signed-in user.
 */
export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "You must be signed in to view messages." },
        { status: 401 }
      );
    }

    const { id: conversationId } = await context.params;

    if (!conversationId) {
      return NextResponse.json(
        { success: false, error: "Conversation ID is required." },
        { status: 400 }
      );
    }

    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (workspaceError) {
      console.error("Inbox messages: workspace lookup failed", workspaceError);
      return NextResponse.json(
        { success: false, error: "Unable to load your workspace." },
        { status: 500 }
      );
    }

    if (!workspace) {
      return NextResponse.json(
        { success: false, error: "No workspace was found for this account." },
        { status: 404 }
      );
    }

    const { data: conversation, error: conversationError } = await supabase
      .from("conversations")
      .select("id, workspace_id, customer_id, channel")
      .eq("id", conversationId)
      .eq("workspace_id", workspace.id)
      .maybeSingle();

    if (conversationError) {
      console.error("Inbox messages: conversation lookup failed", conversationError);
      return NextResponse.json(
        { success: false, error: "Unable to load this conversation." },
        { status: 500 }
      );
    }

    if (!conversation) {
      return NextResponse.json(
        { success: false, error: "Conversation not found." },
        { status: 404 }
      );
    }

    // On opening a Telegram thread, pull recent history from the authenticated
    // TDLib personal account and persist unseen provider messages.
    if (String(conversation.channel || "").toLowerCase().includes("telegram")) {
      const { data: customer, error: customerError } = await supabase
        .from("customers")
        .select("external_customer_id")
        .eq("id", conversation.customer_id)
        .eq("workspace_id", workspace.id)
        .maybeSingle();
      if (customerError) throw customerError;
      if (customer?.external_customer_id) {
        const connectorUrl = process.env.TELEGRAM_CONNECTOR_URL?.trim();
        const connectorSecret = process.env.TELEGRAM_CONNECTOR_SECRET;
        if (connectorUrl && connectorSecret) {
          const historyUrl = new URL(`/v1/inbox/chats/${encodeURIComponent(customer.external_customer_id)}/messages`, connectorUrl);
          historyUrl.searchParams.set("workspaceId", workspace.id);
          historyUrl.searchParams.set("limit", "80");
          const historyResponse = await fetch(historyUrl, {
            headers: { "x-connector-secret": connectorSecret },
            cache: "no-store",
            signal: AbortSignal.timeout(25000),
          });
          const historyResult = await historyResponse.json().catch(() => ({}));
          if (historyResponse.ok && Array.isArray(historyResult.messages)) {
            for (const telegramMessage of historyResult.messages as Array<Record<string, unknown>>) {
              const providerId = `telegram:${customer.external_customer_id}:${String(telegramMessage.id)}`;
              const exists = await supabase.from("messages").select("id")
                .eq("workspace_id", workspace.id).eq("provider_event_id", providerId).maybeSingle();
              if (exists.error) throw exists.error;
              if (exists.data) continue;
              const saved = await supabase.from("messages").insert({
                workspace_id: workspace.id,
                conversation_id: conversationId,
                external_message_id: String(telegramMessage.id),
                provider_event_id: providerId,
                sender_type: (telegramMessage.is_outgoing ?? telegramMessage.outgoing) ? "agent" : "customer",
                content: String(telegramMessage.text || (telegramMessage.content_type ? `[${String(telegramMessage.content_type)}]` : "")),
                message_text: String(telegramMessage.text || (telegramMessage.content_type ? `[${String(telegramMessage.content_type)}]` : "")),
                delivery_status: "received",
                ai_generated: false,
                provider_payload: telegramMessage,
              });
              if (saved.error) throw saved.error;
            }
          } else {
            console.warn("Telegram history sync skipped:", historyResult.error || historyResponse.status, historyResult);
          }
        }
      }
    }

    const { data: rows, error: messagesError } = await supabase
      .from("messages")
      .select("*")
      .eq("workspace_id", workspace.id)
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (messagesError) {
      console.error("Inbox messages: message query failed", messagesError);
      return NextResponse.json(
        { success: false, error: "Unable to load message history." },
        { status: 500 }
      );
    }

    const messages = (rows ?? []).map((row: Record<string, unknown>) => ({
      ...row,
      content: row.content ?? row.message_text ?? row.body ?? row.text ?? "",
      sender_type: row.sender_type ?? row.sender ?? row.role ?? "unknown",
    }));

    return NextResponse.json({ success: true, conversationId, messages });
  } catch (error) {
    console.error("Inbox messages: unexpected route error", error);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred while loading messages." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/inbox/conversations/[id]/messages
 * Saves an agent reply to the database. This does not deliver it to an external
 * messaging channel until a channel adapter is implemented.
 */
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "You must be signed in to send a message." },
        { status: 401 }
      );
    }

    const { id: conversationId } = await context.params;
    const payload: unknown = await request.json().catch(() => null);
    const text =
      typeof payload === "object" &&
      payload !== null &&
      "content" in payload &&
      typeof payload.content === "string"
        ? payload.content.trim()
        : "";

    if (!conversationId || !text) {
      return NextResponse.json(
        { success: false, error: "Conversation ID and message content are required." },
        { status: 400 }
      );
    }

    if (text.length > 10000) {
      return NextResponse.json(
        { success: false, error: "Message is too long (maximum 10,000 characters)." },
        { status: 400 }
      );
    }

    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (workspaceError) {
      console.error("Send inbox message: workspace lookup failed", workspaceError);
      return NextResponse.json(
        { success: false, error: "Unable to load your workspace." },
        { status: 500 }
      );
    }

    if (!workspace) {
      return NextResponse.json(
        { success: false, error: "No workspace was found for this account." },
        { status: 404 }
      );
    }

    const { data: conversation, error: conversationError } = await supabase
      .from("conversations")
      .select("id, workspace_id, customer_id, channel, status, human_takeover")
      .eq("id", conversationId)
      .eq("workspace_id", workspace.id)
      .maybeSingle();

    if (conversationError) {
      console.error("Send inbox message: conversation lookup failed", conversationError);
      return NextResponse.json(
        { success: false, error: "Unable to verify this conversation." },
        { status: 500 }
      );
    }

    if (!conversation) {
      return NextResponse.json(
        { success: false, error: "Conversation not found." },
        { status: 404 }
      );
    }

    let deliveryStatus = "queued";
    let providerMessageId: string | null = null;
    let externallyDelivered = false;

    // Telegram personal-account replies are delivered through the existing
    // persistent TDLib connector. Other channel adapters are handled separately.
    if (String(conversation.channel || "").toLowerCase().includes("telegram")) {
      const { data: customer, error: customerError } = await supabase
        .from("customers")
        .select("external_customer_id")
        .eq("id", conversation.customer_id)
        .eq("workspace_id", workspace.id)
        .maybeSingle();
      if (customerError || !customer?.external_customer_id) {
        return NextResponse.json({ success: false, error: "Telegram chat ID is missing for this conversation." }, { status: 400 });
      }
      const connectorUrl = process.env.TELEGRAM_CONNECTOR_URL?.trim();
      const connectorSecret = process.env.TELEGRAM_CONNECTOR_SECRET;
      if (!connectorUrl || !connectorSecret) {
        return NextResponse.json({ success: false, error: "Telegram connector is not configured." }, { status: 503 });
      }
      let telegramResponse: Response;
      try {
        telegramResponse = await fetch(new URL("/v1/inbox/send", connectorUrl), {
          method: "POST",
          headers: { "content-type": "application/json", "x-connector-secret": connectorSecret },
          body: JSON.stringify({ workspaceId: workspace.id, chatId: customer.external_customer_id, text }),
          cache: "no-store",
          signal: AbortSignal.timeout(25000),
        });
      } catch {
        return NextResponse.json({ success: false, error: "Could not reach Telegram connector. Message was not saved as sent." }, { status: 502 });
      }
      const telegramResult = await telegramResponse.json().catch(() => ({}));
      if (!telegramResponse.ok || telegramResult.ok !== true) {
        return NextResponse.json({ success: false, error: typeof telegramResult.error === "string" ? telegramResult.error : "Telegram failed to send the reply." }, { status: 502 });
      }
      deliveryStatus = "sent";
      providerMessageId = String(telegramResult.message?.id || "");
      externallyDelivered = true;
    }

    const { data: message, error: insertError } = await supabase
      .from("messages")
      .insert({
        workspace_id: workspace.id,
        conversation_id: conversationId,
        sender_type: "agent",
        content: text,
        message_text: text,
        delivery_status: deliveryStatus,
        external_message_id: providerMessageId,
        provider_event_id: providerMessageId ? `telegram:${conversation.customer_id}:${providerMessageId}` : null,
        ai_generated: false,
      })
      .select("*")
      .single();

    if (insertError) {
      console.error("Send inbox message: insert failed", insertError);
      return NextResponse.json(
        {
          success: false,
          error: "Message could not be saved. Check the messages table schema and RLS policies.",
        },
        { status: 500 }
      );
    }

    const { error: updateError } = await supabase
      .from("conversations")
      .update({
        updated_at: new Date().toISOString(),
        human_takeover: true,
        ai_enabled: false,
      })
      .eq("id", conversationId)
      .eq("workspace_id", workspace.id);

    if (updateError) {
      console.error("Send inbox message: conversation update failed", updateError);
    }

    return NextResponse.json({
      success: true,
      message,
      deliveryStatus,
      externallyDelivered,
      warning: externallyDelivered ? null : "Saved in SleepReply AI. External delivery is not yet connected for this channel.",
    });
  } catch (error) {
    console.error("Send inbox message: unexpected route error", error);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred while saving your message." },
      { status: 500 }
    );
  }
}
