import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const TIMEOUT = 25000;

async function authWorkspace() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("AUTH_REQUIRED");
  const { data: workspace, error } = await supabase.from("workspaces").select("id").eq("owner_id", user.id).maybeSingle();
  if (error) throw new Error("WORKSPACE_LOOKUP_FAILED");
  if (!workspace) throw new Error("WORKSPACE_NOT_FOUND");
  return { supabase, workspaceId: String(workspace.id) };
}

async function connector(path: string, workspaceId: string, method = "GET", body?: Record<string, unknown>) {
  const base = process.env.TELEGRAM_CONNECTOR_URL?.trim();
  const secret = process.env.TELEGRAM_CONNECTOR_SECRET;
  if (!base || !secret) throw new Error("TELEGRAM_CONNECTOR_NOT_CONFIGURED");
  const url = new URL(`/v1/inbox/${path}`, base);
  if (method === "GET") url.searchParams.set("workspaceId", workspaceId);
  const response = await fetch(url, {
    method, headers: { "content-type": "application/json", "x-connector-secret": secret },
    body: method === "POST" ? JSON.stringify({ workspaceId, ...(body || {}) }) : undefined,
    cache: "no-store", signal: AbortSignal.timeout(TIMEOUT),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : `Telegram connector returned ${response.status}`);
  return result as Record<string, any>;
}

export async function GET(request: NextRequest) {
  try {
    const { supabase, workspaceId } = await authWorkspace();
    const chatId = request.nextUrl.searchParams.get("chatId");
    if (!chatId) {
      const result = await connector("chats", workspaceId);
      let synced = 0;
      for (const chat of (result.chats || []) as Array<Record<string, any>>) {
        const externalId = String(chat.id);
        let customer = await supabase.from("customers").select("id").eq("workspace_id", workspaceId).eq("channel", "telegram").eq("external_customer_id", externalId).maybeSingle();
        if (customer.error) throw customer.error;
        if (!customer.data) {
          const created = await supabase.from("customers").insert({ workspace_id: workspaceId, channel: "telegram", external_customer_id: externalId, full_name: String(chat.title || "Telegram chat") }).select("id").single();
          if (created.error) throw created.error;
          customer = { data: created.data, error: null } as any;
        }
        const existing = await supabase.from("conversations").select("id").eq("workspace_id", workspaceId).eq("customer_id", customer.data!.id).eq("channel", "telegram").neq("status", "closed").limit(1).maybeSingle();
        if (existing.error) throw existing.error;
        if (!existing.data) {
          const created = await supabase.from("conversations").insert({ workspace_id: workspaceId, customer_id: customer.data!.id, channel: "telegram", status: "open", ai_enabled: false, human_takeover: true }).select("id").single();
          if (created.error) throw created.error;
        }
        synced++;
      }
      return NextResponse.json({ success: true, chats: result.chats || [], synced });
    }

    const history = await connector(`history?chatId=${encodeURIComponent(chatId)}&limit=80`, workspaceId);
    const customer = await supabase.from("customers").select("id").eq("workspace_id", workspaceId).eq("channel", "telegram").eq("external_customer_id", String(chatId)).maybeSingle();
    if (customer.error || !customer.data) return NextResponse.json({ success: false, error: "Telegram customer was not synced yet. Refresh inbox first." }, { status: 404 });
    const conversation = await supabase.from("conversations").select("id").eq("workspace_id", workspaceId).eq("customer_id", customer.data.id).eq("channel", "telegram").neq("status", "closed").limit(1).maybeSingle();
    if (conversation.error || !conversation.data) return NextResponse.json({ success: false, error: "Telegram conversation not found." }, { status: 404 });
    let saved = 0;
    for (const message of (history.messages || []) as Array<Record<string, any>>) {
      const providerId = `telegram:${chatId}:${message.id}`;
      const exists = await supabase.from("messages").select("id").eq("workspace_id", workspaceId).eq("provider_event_id", providerId).maybeSingle();
      if (exists.error) throw exists.error;
      if (exists.data) continue;
      const insert = await supabase.from("messages").insert({ workspace_id: workspaceId, conversation_id: conversation.data.id, external_message_id: String(message.id), provider_event_id: providerId, sender_type: message.outgoing ? "agent" : "customer", message_text: String(message.text || (message.type !== "messageText" ? `[${message.type}]` : "")), delivery_status: "received", ai_generated: false, provider_payload: message }).select("id").single();
      if (insert.error) throw insert.error;
      saved++;
    }
    await supabase.from("conversations").update({ last_message_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", conversation.data.id).eq("workspace_id", workspaceId);
    return NextResponse.json({ success: true, conversationId: conversation.data.id, messages: history.messages || [], saved });
  } catch (error) {
    const message = error instanceof Error ? error.message : "INBOX_SYNC_FAILED";
    const status = message === "AUTH_REQUIRED" ? 401 : message === "WORKSPACE_NOT_FOUND" ? 404 : 500;
    return NextResponse.json({ success: false, error: message }, { status });
  }
}
