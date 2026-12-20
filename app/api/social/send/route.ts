import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendSocialMessage } from "@/lib/social/send";
import type { SocialChannel } from "@/lib/social/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowedChannels: SocialChannel[] = [
  "whatsapp",
  "instagram",
  "facebook",
  "telegram",
  "twitter",
  "tiktok",
];

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Sign in required." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const conversationId =
      typeof body?.conversationId === "string" ? body.conversationId : "";
    const text = typeof body?.content === "string" ? body.content.trim() : "";

    if (!conversationId || !text) {
      return NextResponse.json(
        { success: false, error: "conversationId and content are required." },
        { status: 400 }
      );
    }
    if (text.length > 4000) {
      return NextResponse.json(
        { success: false, error: "Message exceeds 4,000 characters." },
        { status: 400 }
      );
    }

    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (workspaceError || !workspace) {
      return NextResponse.json(
        { success: false, error: "Workspace not found or unavailable." },
        { status: 404 }
      );
    }

    const { data: conversation, error: convError } = await supabase
      .from("conversations")
      .select("id, workspace_id, channel, customer_id")
      .eq("id", conversationId)
      .eq("workspace_id", workspace.id)
      .maybeSingle();

    if (convError || !conversation) {
      return NextResponse.json(
        { success: false, error: "Conversation not found." },
        { status: 404 }
      );
    }

    const channelName = conversation.channel as SocialChannel;
    if (!allowedChannels.includes(channelName)) {
      return NextResponse.json(
        { success: false, error: "This channel is not supported for external sending." },
        { status: 400 }
      );
    }

    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .select("external_customer_id, channel")
      .eq("id", conversation.customer_id)
      .eq("workspace_id", workspace.id)
      .maybeSingle();

    if (customerError || !customer?.external_customer_id) {
      return NextResponse.json(
        { success: false, error: "Customer platform recipient ID is missing." },
        { status: 422 }
      );
    }

    const { data: connectedChannel, error: channelError } = await supabase
      .from("connected_channels")
      .select("*")
      .eq("workspace_id", workspace.id)
      .eq("channel", channelName)
      .eq("connected", true)
      .eq("enabled", true)
      .maybeSingle();

    if (channelError || !connectedChannel) {
      return NextResponse.json(
        { success: false, error: "This channel is not connected and enabled." },
        { status: 409 }
      );
    }

    // NOTE: This currently assumes access_token_encrypted contains a usable token.
    // Replace with server-side decryption before storing encrypted credentials in production.
    const token = connectedChannel.access_token_encrypted as string | null;
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Channel access token is missing." },
        { status: 422 }
      );
    }

    // Telegram's sender adapter expects the bot token as externalAccountId.
    // Other adapters expect the provider account/page/business ID there.
    const accountId =
      channelName === "telegram"
        ? token
        : String(connectedChannel.external_account_id || "");

    if (channelName !== "telegram" && !accountId) {
      return NextResponse.json(
        { success: false, error: "Provider account ID is missing." },
        { status: 422 }
      );
    }

    const { data: saved, error: insertError } = await supabase
      .from("messages")
      .insert({
        workspace_id: workspace.id,
        conversation_id: conversation.id,
        sender_type: "agent",
        message_text: text,
        delivery_status: "queued",
        ai_generated: false,
      })
      .select("*")
      .single();

    if (insertError || !saved) {
      console.error("Social send: message insert failed", insertError);
      return NextResponse.json(
        { success: false, error: "Could not save message." },
        { status: 500 }
      );
    }

    try {
      const sent = await sendSocialMessage({
        channel: channelName,
        recipientId: customer.external_customer_id,
        text,
        accessToken: token,
        externalAccountId: accountId,
      });

      const update = await supabase
        .from("messages")
        .update({
          delivery_status: "sent",
          external_message_id: sent.providerMessageId || null,
        })
        .eq("id", saved.id)
        .eq("workspace_id", workspace.id);

      await supabase
        .from("conversations")
        .update({
          human_takeover: true,
          ai_enabled: false,
          last_message_at: new Date().toISOString(),
        })
        .eq("id", conversation.id)
        .eq("workspace_id", workspace.id);

      return NextResponse.json({
        success: true,
        message: {
          ...saved,
          delivery_status: "sent",
          external_message_id: sent.providerMessageId || null,
        },
        externallyDelivered: true,
        provider: channelName,
        providerStatusUpdateError: update.error?.message || null,
      });
    } catch (sendError) {
      const detail =
        sendError instanceof Error ? sendError.message : "Provider send failed.";

      await supabase
        .from("messages")
        .update({ delivery_status: "failed" })
        .eq("id", saved.id)
        .eq("workspace_id", workspace.id);

      console.error("Social send failed", sendError);
      return NextResponse.json(
        {
          success: false,
          messageId: saved.id,
          deliveryStatus: "failed",
          externallyDelivered: false,
          error: detail,
        },
        { status: 502 }
      );
    }
  } catch (error) {
    console.error("Social send route error", error);
    return NextResponse.json(
      { success: false, error: "Unexpected social send error." },
      { status: 500 }
    );
  }
}
