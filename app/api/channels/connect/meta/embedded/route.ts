import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { saveConnectedChannelToken } from "@/lib/social/save-connected-channel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GRAPH_VERSION = process.env.META_GRAPH_API_VERSION || "v27.0";

type EmbeddedSignupBody = {
  channel?: "whatsapp" | "instagram" | "facebook";
  code?: string;
  wabaId?: string;
  phoneNumberId?: string;
  pageId?: string;
  instagramAccountId?: string;
  accountName?: string;
};

async function graphGet<T>(path: string, token: string): Promise<T> {
  const url = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/${path}`);
  url.searchParams.set("access_token", token);
  const response = await fetch(url, { method: "GET", cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof data?.error?.message === "string"
      ? data.error.message
      : "Meta Graph API request failed.";
    throw new Error(message);
  }
  return data as T;
}

async function exchangeCode(code: string): Promise<{ access_token: string; expires_in?: number }> {
  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  if (!appId || !appSecret) throw new Error("Meta app credentials are missing from server environment.");

  const url = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token`);
  url.searchParams.set("client_id", appId);
  url.searchParams.set("client_secret", appSecret);
  url.searchParams.set("code", code);

  const response = await fetch(url, { method: "GET", cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) {
    throw new Error(data?.error?.message || "Meta authorization code could not be exchanged.");
  }
  return data;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as EmbeddedSignupBody;
    const channel = body.channel;
    const code = body.code?.trim();

    if (!code || !channel || !["whatsapp", "instagram", "facebook"].includes(channel)) {
      return NextResponse.json({ error: "Provide a valid channel and Meta authorization code." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) {
      return NextResponse.json({ error: "Sign in before connecting a Meta account." }, { status: 401 });
    }

    // Resolve the signed-in user's owned workspace. The client cannot submit an arbitrary workspace ID.
    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id")
      .eq("owner_id", auth.user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (workspaceError || !workspace) {
      return NextResponse.json({ error: "Could not find a workspace owned by this account." }, { status: 403 });
    }

    const token = await exchangeCode(code);
    let accountId = "";
    let accountName = body.accountName?.trim() || "";
    let metadata: Record<string, unknown> = {
      provider: "meta",
      signup_method: "embedded_signup",
      connected_by_user_id: auth.user.id,
    };

    if (channel === "whatsapp") {
      const wabaId = body.wabaId?.trim();
      const phoneNumberId = body.phoneNumberId?.trim();
      if (!wabaId || !phoneNumberId) {
        return NextResponse.json({ error: "Meta signup did not return the WhatsApp Business Account and phone number IDs." }, { status: 400 });
      }

      const phone = await graphGet<{ display_phone_number?: string; verified_name?: string }>(
        `${phoneNumberId}?fields=display_phone_number,verified_name`,
        token.access_token
      );
      accountId = phoneNumberId;
      accountName = accountName || phone.verified_name || phone.display_phone_number || `WhatsApp ${phoneNumberId}`;
      metadata = { ...metadata, waba_id: wabaId, display_phone_number: phone.display_phone_number || null, verified_name: phone.verified_name || null };
    } else if (channel === "facebook") {
      const pageId = body.pageId?.trim();
      if (!pageId) return NextResponse.json({ error: "Meta signup did not return a Facebook Page ID." }, { status: 400 });
      const page = await graphGet<{ name?: string }>(`${pageId}?fields=name`, token.access_token);
      accountId = pageId;
      accountName = accountName || page.name || `Facebook Page ${pageId}`;
      metadata = { ...metadata, page_id: pageId };
    } else {
      const instagramAccountId = body.instagramAccountId?.trim();
      if (!instagramAccountId) return NextResponse.json({ error: "Meta signup did not return an Instagram account ID." }, { status: 400 });
      const instagram = await graphGet<{ username?: string; name?: string }>(`${instagramAccountId}?fields=username,name`, token.access_token);
      accountId = instagramAccountId;
      accountName = accountName || instagram.username || instagram.name || `Instagram ${instagramAccountId}`;
      metadata = { ...metadata, instagram_account_id: instagramAccountId };
    }

    const saved = await saveConnectedChannelToken(workspace.id, {
      channel,
      accountName,
      externalAccountId: accountId,
      accessToken: token.access_token,
      tokenExpiresAt: token.expires_in ? new Date(Date.now() + token.expires_in * 1000).toISOString() : null,
      providerMetadata: metadata,
    });

    return NextResponse.json({ success: true, channel: saved });
  } catch (error) {
    // Do not include raw provider payloads or access tokens in logs/responses.
    const message = error instanceof Error ? error.message : "Meta channel connection failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
