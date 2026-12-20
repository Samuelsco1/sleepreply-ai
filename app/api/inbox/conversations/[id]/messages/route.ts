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
      .select("id, workspace_id")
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
      .select("id, workspace_id, status, human_takeover")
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

    const { data: message, error: insertError } = await supabase
      .from("messages")
      .insert({
        workspace_id: workspace.id,
        conversation_id: conversationId,
        sender_type: "agent",
        content: text,
        delivery_status: "queued",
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
      deliveryStatus: "queued",
      externallyDelivered: false,
      warning:
        "Saved in SleepReply AI, but not sent to the external messaging channel yet.",
    });
  } catch (error) {
    console.error("Send inbox message: unexpected route error", error);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred while saving your message." },
      { status: 500 }
    );
  }
}
