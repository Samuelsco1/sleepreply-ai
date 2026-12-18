import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type DiagnosticStage =
  | "environment"
  | "auth"
  | "workspace"
  | "conversations"
  | "complete";

function safeError(error: unknown) {
  if (!error || typeof error !== "object") {
    return { message: String(error ?? "Unknown error") };
  }

  const value = error as {
    message?: string;
    code?: string;
    details?: string;
    hint?: string;
  };

  // This detail is written to Vercel server logs only. Never send SQL/schema
  // details or credentials to the browser.
  return {
    message: value.message ?? "Unknown Supabase error",
    code: value.code,
    details: value.details,
    hint: value.hint,
  };
}

export async function GET(_request: NextRequest) {
  let stage: DiagnosticStage = "environment";

  try {
    const hasUrl = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
    const hasAnonKey = Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

    console.info("[SleepReply Inbox diagnostic] Environment check", {
      hasSupabaseUrl: hasUrl,
      hasSupabaseAnonKey: hasAnonKey,
    });

    if (!hasUrl || !hasAnonKey) {
      return NextResponse.json(
        {
          success: false,
          stage,
          error: "Supabase environment variables are missing.",
          checks: { hasSupabaseUrl: hasUrl, hasSupabaseAnonKey: hasAnonKey },
        },
        { status: 500 }
      );
    }

    stage = "auth";
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError) {
      console.error("[SleepReply Inbox diagnostic] Auth check failed", safeError(authError));
      return NextResponse.json(
        {
          success: false,
          stage,
          error: "Supabase authentication check failed. Check the server log for details.",
          code: authError.code ?? null,
        },
        { status: 401 }
      );
    }

    if (!authData.user) {
      console.warn("[SleepReply Inbox diagnostic] Request has no authenticated user.");
      return NextResponse.json(
        {
          success: false,
          stage,
          error: "No Supabase user session was found. Sign in with Supabase Auth first.",
        },
        { status: 401 }
      );
    }

    console.info("[SleepReply Inbox diagnostic] Authenticated user", {
      userId: authData.user.id,
      emailConfirmed: Boolean(authData.user.email_confirmed_at),
    });

    stage = "workspace";
    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id, owner_id")
      .eq("owner_id", authData.user.id)
      .maybeSingle();

    if (workspaceError) {
      console.error("[SleepReply Inbox diagnostic] Workspace query failed", safeError(workspaceError));
      return NextResponse.json(
        {
          success: false,
          stage,
          error: "Workspace lookup failed. Check the server log for the Supabase error.",
          code: workspaceError.code ?? null,
        },
        { status: 500 }
      );
    }

    if (!workspace) {
      console.warn("[SleepReply Inbox diagnostic] Authenticated user has no workspace.", {
        userId: authData.user.id,
      });
      return NextResponse.json(
        {
          success: false,
          stage,
          error: "No workspace was found for this account. Check the workspace creation trigger/table.",
        },
        { status: 404 }
      );
    }

    console.info("[SleepReply Inbox diagnostic] Workspace found", {
      workspaceId: workspace.id,
    });

    stage = "conversations";
    // select("*") is intentionally used for this temporary diagnostic check:
    // it avoids guessing conversation columns and only checks table access.
    const { data: conversations, error: conversationsError } = await supabase
      .from("conversations")
      .select("*")
      .eq("workspace_id", workspace.id)
      .limit(5);

    if (conversationsError) {
      console.error("[SleepReply Inbox diagnostic] Conversations query failed", safeError(conversationsError));
      return NextResponse.json(
        {
          success: false,
          stage,
          error: "Conversation table/query failed. Check the server log for the Supabase error.",
          code: conversationsError.code ?? null,
        },
        { status: 500 }
      );
    }

    console.info("[SleepReply Inbox diagnostic] Conversation query succeeded", {
      workspaceId: workspace.id,
      rowCount: conversations?.length ?? 0,
    });

    stage = "complete";
    return NextResponse.json({
      success: true,
      stage,
      message: "Authentication, workspace lookup, and conversation-table access all passed.",
      checks: {
        authenticated: true,
        workspaceFound: true,
        conversationQueryPassed: true,
        conversationRowsSampled: conversations?.length ?? 0,
      },
      note: "This temporary diagnostic endpoint does not return inbox data. Replace it with the production inbox route after identifying the failing step.",
    });
  } catch (error) {
    console.error("[SleepReply Inbox diagnostic] Unexpected failure", {
      stage,
      error: safeError(error),
    });

    return NextResponse.json(
      {
        success: false,
        stage,
        error: "Unexpected inbox diagnostic failure. Check Vercel Runtime Logs for the detailed error.",
      },
      { status: 500 }
    );
  }
}
