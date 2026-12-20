import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const META_VERSION = process.env.META_GRAPH_API_VERSION || "v27.0";
const CHANNELS = new Set(["whatsapp", "instagram", "facebook"]);

export async function GET(request: NextRequest) {
  const channel = request.nextUrl.searchParams.get("channel") || "";
  if (!CHANNELS.has(channel)) return NextResponse.json({ error: "Unsupported Meta channel." }, { status: 400 });

  const appId = process.env.META_APP_ID;
  const redirectUri = process.env.META_OAUTH_REDIRECT_URI;
  if (!appId || !redirectUri) {
    return NextResponse.json({ error: "Meta OAuth environment is not configured." }, { status: 500 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.redirect(new URL("/login?next=/dashboard/integrations", request.url));

  const { data: workspace, error: workspaceError } = await supabase
    .from("workspaces").select("id").eq("owner_id", user.id).maybeSingle();
  if (workspaceError || !workspace) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });

  const state = crypto.randomUUID();
  const cookieStore = await import("next/headers").then((m) => m.cookies());
  cookieStore.set("sr_meta_oauth_state", state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
  cookieStore.set("sr_meta_oauth_channel", channel, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
  cookieStore.set("sr_meta_oauth_workspace", workspace.id, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });

  const scopes = [
    "pages_show_list", "pages_manage_metadata", "pages_messaging",
    "instagram_basic", "instagram_manage_messages",
    "business_management", "whatsapp_business_management", "whatsapp_business_messaging",
  ].join(",");
  const url = new URL(`https://www.facebook.com/${META_VERSION}/dialog/oauth`);
  url.searchParams.set("client_id", appId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", scopes);
  return NextResponse.redirect(url);
}
