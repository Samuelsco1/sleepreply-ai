import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type ConversationRow = {
  id: string;
  workspace_id: string;
  customer_id: string | null;
  channel: string | null;
  status: string | null;
  ai_enabled: boolean | null;
  human_takeover: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type CustomerRow = {
  id: string;
  name?: string | null;
  full_name?: string | null;
  email?: string | null;
  phone?: string | null;
};

type MessageRow = {
  id: string;
  conversation_id: string;
  sender_type: string;
  content?: string | null;
  message_text?: string | null;
  body?: string | null;
  created_at?: string | null;
  delivery_status?: string | null;
};

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "You must be signed in to view your inbox." },
        { status: 401 }
      );
    }

    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (workspaceError) {
      console.error("Inbox workspace lookup failed:", workspaceError.message);
      return NextResponse.json(
        { success: false, error: "Unable to load your workspace." },
        { status: 500 }
      );
    }

    if (!workspace) {
      return NextResponse.json({ success: true, conversations: [] });
    }

    const { data: conversationRows, error: conversationsError } = await supabase
      .from("conversations")
      .select(
        "id, workspace_id, customer_id, channel, status, ai_enabled, human_takeover, created_at, updated_at"
      )
      .eq("workspace_id", workspace.id)
      .order("updated_at", { ascending: false });

    if (conversationsError) {
      console.error("Inbox conversation query failed:", conversationsError.message);
      return NextResponse.json(
        { success: false, error: "Unable to load conversations." },
        { status: 500 }
      );
    }

    const conversations = (conversationRows ?? []) as ConversationRow[];
    if (conversations.length === 0) {
      return NextResponse.json({ success: true, conversations: [] });
    }

    const customerIds = [
      ...new Set(
        conversations
          .map((conversation) => conversation.customer_id)
          .filter((id): id is string => Boolean(id))
      ),
    ];

    const conversationIds = conversations.map((conversation) => conversation.id);

    const [customersResult, messagesResult] = await Promise.all([
      customerIds.length
        ? supabase
            .from("customers")
            .select("id, name, full_name, email, phone")
            .eq("workspace_id", workspace.id)
            .in("id", customerIds)
        : Promise.resolve({ data: [], error: null }),
      supabase
        .from("messages")
        .select(
          "id, conversation_id, sender_type, content, message_text, body, created_at, delivery_status"
        )
        .eq("workspace_id", workspace.id)
        .in("conversation_id", conversationIds)
        .order("created_at", { ascending: false })
        .limit(500),
    ]);

    if (customersResult.error) {
      console.error("Inbox customer query failed:", customersResult.error.message);
    }

    if (messagesResult.error) {
      console.error("Inbox message query failed:", messagesResult.error.message);
      return NextResponse.json(
        { success: false, error: "Unable to load message history." },
        { status: 500 }
      );
    }

    const customers = (customersResult.data ?? []) as CustomerRow[];
    const messages = (messagesResult.data ?? []) as MessageRow[];

    const customerById = new Map(customers.map((customer) => [customer.id, customer]));
    const latestMessageByConversation = new Map<string, MessageRow>();

    for (const message of messages) {
      if (!latestMessageByConversation.has(message.conversation_id)) {
        latestMessageByConversation.set(message.conversation_id, message);
      }
    }

    const result = conversations.map((conversation) => {
      const customer = conversation.customer_id
        ? customerById.get(conversation.customer_id)
        : undefined;
      const latestMessage = latestMessageByConversation.get(conversation.id);

      return {
        ...conversation,
        customer: customer
          ? {
              id: customer.id,
              name: customer.name || customer.full_name || customer.email || "Customer",
              email: customer.email ?? null,
              phone: customer.phone ?? null,
            }
          : {
              id: conversation.customer_id,
              name: "Customer",
              email: null,
              phone: null,
            },
        latestMessage: latestMessage
          ? {
              id: latestMessage.id,
              senderType: latestMessage.sender_type,
              text:
                latestMessage.content ??
                latestMessage.message_text ??
                latestMessage.body ??
                "",
              createdAt: latestMessage.created_at ?? null,
              deliveryStatus: latestMessage.delivery_status ?? null,
            }
          : null,
      };
    });

    return NextResponse.json({ success: true, conversations: result });
  } catch (error) {
    console.error("Inbox conversations route error:", error);
    return NextResponse.json(
      { success: false, error: "Unexpected error loading inbox conversations." },
      { status: 500 }
    );
  }
}
