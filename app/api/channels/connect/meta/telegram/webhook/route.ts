import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getChannelAccessToken } from "@/lib/security/get-channel-access-token";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const { data: workspace, error } = await supabase.from("workspaces").select("id").eq("owner_id", user.id).maybeSingle();
    if (error || !workspace) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });

    const { data: channel, error: channelError } = await supabase.from("connected_channels")
      .select("id,access_token_encrypted,provider_metadata,channel_account_id")
      .eq("workspace_id", workspace.id).eq("channel", "telegram").eq("is_connected", true).maybeSingle();
    if (channelError || !channel) return NextResponse.json({ error: "Connect a Telegram bot first." }, { status: 404 });

    const token = getChannelAccessToken(channel.access_token_encrypted);
    const webhookUrl = `${process.env.APP_BASE_URL || request.nextUrl.origin}/api/webhooks/telegram`;
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (!secret) return NextResponse.json({ error: "TELEGRAM_WEBHOOK_SECRET is not configured." }, { status: 500 });

    const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: webhookUrl, secret_token: secret, allowed_updates: ["message", "edited_message"] }),
    });
    const result = await response.json();
    if (!response.ok || !result.ok) return NextResponse.json({ error: "Telegram setWebhook failed. Check your public URL and bot token." }, { status: 502 });
    return NextResponse.json({ success: true, webhookUrl, message: "Telegram webhook registered." });
  } catch {
    return NextResponse.json({ error: "Could not register Telegram webhook." }, { status: 500 });
  }
}
