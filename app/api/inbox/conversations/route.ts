import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ConversationRow = {
  id: string;
  workspace_id: string;
  customer_id?: string | null;
  channel?: string | null;
  status?: string | null;
  ai_enabled?: boolean | null;
  human_takeover?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
};

type CustomerRow = {
  id: string;
  name?: string | null;
  full_name?: string | null;
  email?: string | null;
  phone?: string | null;
  [key: string]: unknown;
};

type MessageRow = {
  id: string;
  conversation_id: string;
  sender_type?: string | null;
  content?: string | null;
  message_text?: string | null;
  body?: string | null;
  text?: string | null;
  created_at?: string | null;
  delivery_status?: string | null;
  [key: string]: unknown;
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

    // Resolve the current user's workspace; never accept a workspace ID from
    // the browser for this listing endpoint.
    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (workspaceError) {
      console.error("Inbox workspace lookup failed:", workspaceError);
      return NextResponse.json(
        { success: false, error: "Unable to load your workspace." },
        { status: 500 }
      );
    }

    if (!workspace) {
      return NextResponse.json({ success: true, conversations: [] });
    }

    // select("*") avoids relying on optional columns that may differ between
    // deployments. The workspace filter is still applied on the server.
    const { data: conversationRows, error: conversationsError } = await supabase
      .from("conversations")
      .select("*")
      .eq("workspace_id", workspace.id);

    if (conversationsError) {
      console.error("Inbox conversation query failed:", conversationsError);
      return NextResponse.json(
        { success: false, error: "Unable to load conversations." },
        { status: 500 }
      );
    }

    const conversations = ((conversationRows ?? []) as ConversationRow[]).sort(
      (a, b) =>
        new Date(b.updated_at ?? b.created_at ?? 0).getTime() -
        new Date(a.updated_at ?? a.created_at ?? 0).getTime()
    );

    if (conversations.length === 0) {
      return NextResponse.json({ success: true, conversations: [] });
    }

    const customerIds = [
      ...new Set(
        conversations
          .map((conversation) => conversation.customer_id)
          .filter((id): id is string => typeof id === "string" && id.length > 0)
      ),
    ];
    const conversationIds = conversations.map((conversation) => conversation.id);

    const [customersResult, messagesResult] = await Promise.all([
      customerIds.length
        ? supabase
            .from("customers")
            .select("*")
            .eq("workspace_id", workspace.id)
            .in("id", customerIds)
        : Promise.resolve({ data: [], error: null }),
      supabase
        .from("messages")
        .select("*")
        .eq("workspace_id", workspace.id)
        .in("conversation_id", conversationIds)
        .order("created_at", { ascending: false })
        .limit(500),
    ]);

    if (customersResult.error) {
      // Conversations can still be shown with a generic customer label.
      console.error("Inbox customer query failed:", customersResult.error);
    }

    if (messagesResult.error) {
      console.error("Inbox message query failed:", messagesResult.error);
      return NextResponse.json(
        { success: false, error: "Unable to load message history." },
        { status: 500 }
      );
    }

    const customers = (customersResult.data ?? []) as CustomerRow[];
    const messages = (messagesResult.data ?? []) as MessageRow[];

    const customerById = new Map(customers.map((customer) => [customer.id, customer]));
    const latestMessageByConversation = new Map<string, MessageRow>();

    // Results are sorted newest first, so the first message per conversation
    // is the latest one.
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
              name:
                customer.name ||
                customer.full_name ||
                customer.email ||
                customer.phone ||
                "Customer",
              email: customer.email ?? null,
              phone: customer.phone ?? null,
            }
          : {
              id: conversation.customer_id ?? null,
              name: "Customer",
              email: null,
              phone: null,
            },
        latestMessage: latestMessage
          ? {
              id: latestMessage.id,
              senderType: latestMessage.sender_type ?? "unknown",
              text:
                latestMessage.content ??
                latestMessage.message_text ??
                latestMessage.body ??
                latestMessage.text ??
                "",
              createdAt: latestMessage.created_at ?? null,
              deliveryStatus: latestMessage.delivery_status ?? null,
            }
          : null,
      };
    });

    return NextResponse.json({ success: true, conversations: result });
  } catch (error) {
    console.error("Inbox conversations route unexpected error:", error);
    return NextResponse.json(
      { success: false, error: "Unexpected error loading inbox conversations." },
      { status: 500 }
    );
  }
}
