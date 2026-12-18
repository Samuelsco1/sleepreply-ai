import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();

    if (error) {
      console.error("[auth/session] getUser failed:", error.message);
      return NextResponse.json(
        { success: false, authenticated: false, error: "Supabase session check failed." },
        { status: 401 }
      );
    }

    if (!data.user) {
      return NextResponse.json(
        { success: true, authenticated: false, message: "No signed-in Supabase user session found." },
        { status: 200 }
      );
    }

    return NextResponse.json({
      success: true,
      authenticated: true,
      user: { id: data.user.id, email: data.user.email },
    });
  } catch (error) {
    console.error("[auth/session] unexpected error:", error);
    return NextResponse.json(
      { success: false, authenticated: false, error: "Unable to check the session. Verify Supabase environment variables." },
      { status: 500 }
    );
  }
}
