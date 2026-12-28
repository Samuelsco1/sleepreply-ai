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

    // Sync Telegram history when available. Connector/schema failures are logged,
    // but must not prevent already-saved messages from loading in the Inbox.
    let telegramSyncWarning: string | null = null;
    if (String(conversation.channel || "").toLowerCase().includes("telegram")) {
      try {
        const { data: customer, error: customerError } = await supabase
          .from("customers")
          .select("external_customer_id")
          .eq("id", conversation.customer_id)
          .eq("workspace_id", workspace.id)
          .maybeSingle();
        if (customerError) throw customerError;
        const chatId = customer?.external_customer_id;
        const connectorUrl = process.env.TELEGRAM_CONNECTOR_URL?.trim();
        const connectorSecret = process.env.TELEGRAM_CONNECTOR_SECRET;
        if (!chatId) telegramSyncWarning = "Telegram chat ID is not saved for this customer.";
        else if (!connectorUrl || !connectorSecret) telegramSyncWarning = "Telegram connector environment settings are missing.";
        else {
          const historyUrl = new URL(`/v1/inbox/chats/${encodeURIComponent(String(chatId))}/messages`, connectorUrl);
          historyUrl.searchParams.set("workspaceId", workspace.id);
          historyUrl.searchParams.set("limit", "80");
          const historyResponse = await fetch(historyUrl, {
            headers: { "x-connector-secret": connectorSecret },
            cache: "no-store",
            signal: AbortSignal.timeout(20000),
          });
          const historyResult = await historyResponse.json().catch(() => ({}));
          if (!historyResponse.ok || !Array.isArray(historyResult.messages)) {
            telegramSyncWarning = typeof historyResult.error === "string" ? historyResult.error : `Telegram history request failed (${historyResponse.status}).`;
          } else {
            for (const item of historyResult.messages as Array<Record<string, unknown>>) {
              const text = String(item.text || (item.content_type ? `[${String(item.content_type)}]` : "[Unsupported Telegram message]"));
              const externalId = String(item.id ?? "");
              if (!externalId) continue;
              // Dedupe by the common external_message_id field. If an optional
              // provider_event_id column exists it can be added in a migration.
              const existing = await supabase.from("messages").select("id")
                .eq("workspace_id", workspace.id)
                .eq("conversation_id", conversationId)
                .eq("external_message_id", externalId)
                .maybeSingle();
              if (existing.error) throw existing.error;
              if (existing.data) continue;
              const saved = await supabase.from("messages").insert({
                workspace_id: workspace.id,
                conversation_id: conversationId,
                external_message_id: externalId,
                sender_type: Boolean(item.is_outgoing ?? item.outgoing) ? "agent" : "customer",
                content: text,
                delivery_status: "received",
                ai_generated: false,
              });
              if (saved.error) throw saved.error;
            }
          }
        }
      } catch (syncError) {
        console.error("Telegram history sync failed (saved history will still load):", syncError);
        telegramSyncWarning = "Could not sync new Telegram messages. Saved messages are still available.";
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

    return NextResponse.json({ success: true, conversationId, messages, syncWarning: telegramSyncWarning });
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
