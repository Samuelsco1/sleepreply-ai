import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { generateCustomerReply } from "@/lib/ai/reply-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ReplyRequestBody = {
  conversationId?: string;
  customerMessage?: string;
};

async function getSupabaseAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error("Missing Supabase URL or anon key.");
  }

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Cookie updates may not be available in Server Components.
        }
      },
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const authClient = await getSupabaseAuthClient();
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "You must be signed in to use AI replies." },
        { status: 401 }
      );
    }

    let body: ReplyRequestBody;
    try {
      body = (await request.json()) as ReplyRequestBody;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const conversationId = body.conversationId?.trim();
    const customerMessage = body.customerMessage?.trim();

    if (!conversationId || !customerMessage) {
      return NextResponse.json(
        { error: "conversationId and customerMessage are required." },
        { status: 400 }
      );
    }

    if (customerMessage.length > 8000) {
      return NextResponse.json(
        { error: "Message is too long. Keep it under 8,000 characters." },
        { status: 413 }
      );
    }

    // Await the async Supabase server client before using .from().
    const db = await createSupabaseServerClient();

    const { data: workspace, error: workspaceError } = await db
      .from("workspaces")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (workspaceError) {
      console.error("Workspace lookup failed:", workspaceError.message);
      return NextResponse.json(
        { error: "Unable to load workspace." },
        { status: 500 }
      );
    }

    if (!workspace) {
      return NextResponse.json(
        { error: "No workspace is linked to your account. Create one first." },
        { status: 403 }
      );
    }

    const { data: conversation, error: conversationError } = await db
      .from("conversations")
      .select(
        "id, workspace_id, customer_id, channel, status, ai_enabled, human_takeover"
      )
      .eq("id", conversationId)
      .eq("workspace_id", workspace.id)
      .maybeSingle();

    if (conversationError) {
      console.error("Conversation lookup failed:", conversationError.message);
      return NextResponse.json(
        { error: "Unable to load conversation." },
        { status: 500 }
      );
    }

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found in your workspace." },
        { status: 404 }
      );
    }

    if (!conversation.ai_enabled || conversation.human_takeover) {
      return NextResponse.json(
        { error: "AI replies are paused for this conversation." },
        { status: 409 }
      );
    }

    const { data: settings, error: settingsError } = await db
      .from("ai_settings")
      .select(
        "business_name, business_description, brand_voice, system_instructions, ai_mode"
      )
      .eq("workspace_id", workspace.id)
      .maybeSingle();

    if (settingsError) {
      console.error("AI settings lookup failed:", settingsError.message);
      return NextResponse.json(
        { error: "Unable to load AI settings." },
        { status: 500 }
      );
    }

    const { data: knowledgeRows, error: knowledgeError } = await db
      .from("business_knowledge")
      .select("content")
      .eq("workspace_id", workspace.id)
      .eq("active", true)
      .limit(30);

    if (knowledgeError) {
      console.error("Business knowledge lookup failed:", knowledgeError.message);
      return NextResponse.json(
        { error: "Unable to load business knowledge." },
        { status: 500 }
      );
    }

    const { data: historyRows, error: historyError } = await db
      .from("messages")
      .select("sender_type, message_text")
      .eq("workspace_id", workspace.id)
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .limit(20);

    if (historyError) {
      console.error("Conversation history lookup failed:", historyError.message);
      return NextResponse.json(
        { error: "Unable to load conversation history." },
        { status: 500 }
      );
    }

    // This route expects the latest customer message to be supplied here.
    // If a channel webhook already saved it, avoid calling this route with
    // the same message unless an idempotency check is added.
    const { error: customerMessageError } = await db.from("messages").insert({
      workspace_id: workspace.id,
      conversation_id: conversationId,
      sender_type: "customer",
      message_text: customerMessage,
      delivery_status: "received",
      ai_generated: false,
    });

    if (customerMessageError) {
      console.error("Customer message save failed:", customerMessageError.message);
      return NextResponse.json(
        { error: "Unable to save customer message." },
        { status: 500 }
      );
    }

    const conversationHistory = (historyRows || [])
      .filter((row) => row.sender_type === "customer" || row.sender_type === "ai")
      .map((row) => ({
        role: row.sender_type === "ai" ? ("assistant" as const) : ("user" as const),
        content: row.message_text as string,
      }));

    const result = await generateCustomerReply({
      businessName: settings?.business_name || "the business",
      businessDescription: settings?.business_description || undefined,
      brandVoice: settings?.brand_voice || undefined,
      systemInstructions: settings?.system_instructions || undefined,
      businessKnowledge: (knowledgeRows || []).map((row) => row.content),
      conversationHistory,
      customerMessage,
    });

    const deliveryStatus = "queued";

    const { data: savedReply, error: replySaveError } = await db
      .from("messages")
      .insert({
        workspace_id: workspace.id,
        conversation_id: conversationId,
        sender_type: "ai",
        message_text: result.reply,
        delivery_status: deliveryStatus,
        ai_generated: true,
      })
      .select("id, message_text, delivery_status")
      .single();

    if (replySaveError) {
      console.error("AI reply save failed:", replySaveError.message);
      return NextResponse.json(
        { error: "AI generated a reply but it could not be saved." },
        { status: 500 }
      );
    }

    if (result.shouldEscalate) {
      const { error: escalationUpdateError } = await db
        .from("conversations")
        .update({
          status: "needs_human",
          ai_enabled: false,
          human_takeover: true,
        })
        .eq("id", conversationId)
        .eq("workspace_id", workspace.id);

      if (escalationUpdateError) {
        console.error("Conversation escalation update failed:", escalationUpdateError.message);
      }
    }

    const { error: lastMessageUpdateError } = await db
      .from("conversations")
      .update({ last_message_at: new Date().toISOString() })
      .eq("id", conversationId)
      .eq("workspace_id", workspace.id);

    if (lastMessageUpdateError) {
      console.error("Conversation timestamp update failed:", lastMessageUpdateError.message);
    }

    return NextResponse.json({
      success: true,
      reply: savedReply.message_text,
      messageId: savedReply.id,
      deliveryStatus: savedReply.delivery_status,
      externallyDelivered: false,
      shouldEscalate: result.shouldEscalate,
      escalationReason: result.escalationReason || null,
      note:
        settings?.ai_mode === "suggestions_only"
          ? "AI reply is saved as a suggestion for human approval."
          : "AI reply is saved as queued. A channel integration is required to deliver it to the customer.",
    });
  } catch (error) {
    console.error("AI reply route error:", error);
    const message =
      error instanceof Error ? error.message : "Unknown server error";

    if (
      message.includes("FREELLMAPI_API_KEY") ||
      message.includes("FREELLMAPI_BASE_URL")
    ) {
      return NextResponse.json(
        { error: "AI provider environment variables are not configured." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error:
          "AI reply failed. Check server logs and your AI provider configuration.",
      },
      { status: 500 }
    );
  }
}
