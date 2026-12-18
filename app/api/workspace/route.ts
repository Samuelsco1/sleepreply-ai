import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "You must be signed in to view your workspace." },
        { status: 401 }
      );
    }

    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id, owner_id, name, created_at")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (workspaceError) {
      console.error("Workspace lookup failed:", workspaceError.message);
      return NextResponse.json(
        { error: "Could not load your workspace." },
        { status: 500 }
      );
    }

    if (!workspace) {
      return NextResponse.json(
        {
          error: "No workspace was found for this account. Please sign out and sign in again, or contact support.",
          workspace: null,
        },
        { status: 404 }
      );
    }

    return NextResponse.json({ workspace });
  } catch (error) {
    console.error("Workspace API error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred while loading your workspace." },
      { status: 500 }
    );
  }
}
