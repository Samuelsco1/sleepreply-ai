
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { saveConnectedChannelToken } from "@/lib/social/save-connected-channel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);

    const botToken =
      typeof body?.botToken === "string"
        ? body.botToken.trim()
        : "";

    if (!botToken || botToken.length > 300) {
      return NextResponse.json(
        {
          success: false,
          error: "Enter a valid Telegram bot token from BotFather.",
        },
        { status: 400 }
      );
    }

    // Validate Telegram bot token
    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${botToken}/getMe`,
      {
        method: "GET",
        cache: "no-store",
      }
    );

    const telegramResult = await telegramResponse.json().catch(() => null);
    const bot = telegramResult?.result;

    if (
      !telegramResponse.ok ||
      telegramResult?.ok !== true ||
      !bot?.id
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Telegram rejected this bot token. Check the token with @BotFather and try again.",
        },
        { status: 400 }
      );
    }

    // Authenticate SleepReply user
    const supabase = await createSupabaseServerClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Your session has expired. Please sign in and try again.",
        },
        { status: 401 }
      );
    }

    // Load user's workspace
    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (workspaceError) {
      console.error(
        "Telegram connect workspace lookup failed:",
        workspaceError.code
      );

      return NextResponse.json(
        {
          success: false,
          error: "Could not load your workspace. Please try again.",
        },
        { status: 500 }
      );
    }

    if (!workspace) {
      return NextResponse.json(
        {
          success: false,
          error: "No workspace was found for your account.",
        },
        { status: 404 }
      );
    }

    // Securely save Telegram bot connection
    const savedChannel = await saveConnectedChannelToken(workspace.id, {
      channel: "telegram",
      accountName: bot.username
        ? `@${bot.username}`
        : bot.first_name || "Telegram Bot",
      externalAccountId: String(bot.id),
      accessToken: botToken,
      providerMetadata: {
        bot_id: bot.id,
        bot_username: bot.username || null,
        bot_first_name: bot.first_name || null,
      },
    });

    return NextResponse.json(
      {
        success: true,
        channel: savedChannel,
      },
      { status: 200 }
    );
  } catch (error) {
    // Never log Telegram bot token or raw provider response
    console.error(
      "Telegram channel connection failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Telegram connection failed. Please try again.",
      },
      { status: 500 }
    );
  }
}