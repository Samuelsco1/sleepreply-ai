import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();

    if (error) {
      // Log the full error in Vercel Function Logs for diagnosis.
      console.error("[auth/session] Supabase auth error:", {
        message: error.message,
        name: error.name,
        status: error.status,
        code: error.code,
      });

      // Return a safe diagnostic message without exposing tokens or secrets.
      return NextResponse.json(
        {
          success: false,
          authenticated: false,
          error: "Supabase session check failed.",
          diagnostic: {
            message: error.message,
            status: error.status ?? null,
            code: error.code ?? null,
          },
        },
        { status: 401 }
      );
    }

    if (!data.user) {
      return NextResponse.json(
        {
          success: true,
          authenticated: false,
          message: "No signed-in Supabase user session found.",
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      success: true,
      authenticated: true,
      user: {
        id: data.user.id,
        email: data.user.email,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown unexpected error";

    console.error("[auth/session] Unexpected error:", message);

    return NextResponse.json(
      {
        success: false,
        authenticated: false,
        error: "Unable to check the session. Verify Supabase environment variables and server client configuration.",
        diagnostic: message,
      },
      { status: 500 }
    );
  }
}
