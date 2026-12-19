import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { decryptChannelToken } from "@/lib/security/channel-token-crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Your session has expired. Please sign in again.",
        },
        { status: 401 }
      );
    }

    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (workspaceError) {
      console.error(
        "Telegram webhook workspace lookup failed:",
        workspaceError.code
      );

      return NextResponse.json(
        { success: false, error: "Could not load your workspace." },
        { status: 500 }
      );
    }

    if (!workspace) {
      return NextResponse.json(
        { success: false, error: "No workspace was found for your account." },
        { status: 404 }
      );
    }

    const { data: channel, error: channelError } = await supabase
      .from("connected_channels")
      .select("id, access_token_encrypted, channel_account_id")
      .eq("workspace_id", workspace.id)
      .eq("channel", "telegram")
      .eq("is_connected", true)
      .maybeSingle();

    if (channelError) {
      console.error(
        "Telegram connected channel lookup failed:",
        channelError.code
      );

      return NextResponse.json(
        { success: false, error: "Could not load your Telegram connection." },
        { status: 500 }
      );
    }

    if (!channel) {
      return NextResponse.json(
        { success: false, error: "Connect a Telegram bot first." },
        { status: 404 }
      );
    }

    const botToken = decryptChannelToken(channel.access_token_encrypted);

    const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;

    if (!webhookSecret) {
      return NextResponse.json(
        {
          success: false,
          error: "Telegram webhook secret is not configured.",
        },
        { status: 500 }
      );
    }

    const appUrl =
      process.env.APP_BASE_URL || process.env.NEXT_PUBLIC_APP_URL;

    if (!appUrl) {
      return NextResponse.json(
        {
          success: false,
          error: "Application base URL is not configured.",
        },
        { status: 500 }
      );
    }

    const webhookUrl = `${appUrl.replace(/\/$/, "")}/api/webhooks/telegram`;

    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${botToken}/setWebhook`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: webhookUrl,
          secret_token: webhookSecret,
        }),
        cache: "no-store",
      }
    );

    const telegramResult = await telegramResponse.json().catch(() => null);

    if (!telegramResponse.ok || telegramResult?.ok !== true) {
      console.error(
        "Telegram setWebhook failed:",
        telegramResult?.description || "Unknown Telegram API error"
      );

      return NextResponse.json(
        {
          success: false,
          error: "Telegram could not register the webhook.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Telegram webhook registered successfully.",
      webhookUrl,
    });
  } catch (error) {
    console.error(
      "Telegram webhook registration failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      {
        success: false,
        error: "Telegram webhook registration failed.",
      },
      { status: 500 }
    );
  }
}