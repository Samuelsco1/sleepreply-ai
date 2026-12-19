import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { saveConnectedChannelToken } from "@/lib/social/save-connected-channel";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const botToken = typeof body.botToken === "string" ? body.botToken.trim() : "";
    if (!botToken || botToken.length > 300) return NextResponse.json({ success: false, error: "Enter a valid Telegram bot token." }, { status: 400 });

    const verify = await fetch(`https://api.telegram.org/bot${botToken}/getMe`, { cache: "no-store" });
    const result = await verify.json();
    if (!verify.ok || !result.ok || !result.result?.id) return NextResponse.json({ success: false, error: "Telegram rejected this bot token. Check it with BotFather." }, { status: 400 });

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ success: false, error: "Please sign in first." }, { status: 401 });
    const { data: workspace, error } = await supabase.from("workspaces").select("id").eq("owner_id", user.id).maybeSingle();
    if (error || !workspace) return NextResponse.json({ success: false, error: "Workspace not found." }, { status: 404 });

    const saved = await saveConnectedChannelToken(workspace.id, {
      channel: "telegram",
      accountName: result.result.username ? `@${result.result.username}` : result.result.first_name || "Telegram Bot",
      externalAccountId: String(result.result.id),
      accessToken: botToken,
      providerMetadata: { bot_username: result.result.username || null, bot_id: result.result.id },
    });
    return NextResponse.json({ success: true, channel: saved });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Telegram connection failed." }, { status: 500 });
  }
}
