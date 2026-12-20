import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { saveConnectedChannelToken } from "@/lib/social/save-connected-channel";

const VERSION = process.env.META_GRAPH_API_VERSION || "v27.0";
const GRAPH = `https://graph.facebook.com/${VERSION}`;

async function graph<T>(path: string, token: string): Promise<T> {
  const response = await fetch(`${GRAPH}${path}${path.includes("?") ? "&" : "?"}access_token=${encodeURIComponent(token)}`, { cache: "no-store" });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error?.message || "Meta API request failed.");
  return data as T;
}

export async function GET(request: NextRequest) {
  const jar = await cookies();
  const state = request.nextUrl.searchParams.get("state");
  const code = request.nextUrl.searchParams.get("code");
  const expectedState = jar.get("sr_meta_oauth_state")?.value;
  const channel = jar.get("sr_meta_oauth_channel")?.value;
  const workspaceId = jar.get("sr_meta_oauth_workspace")?.value;
  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  const redirectUri = process.env.META_OAUTH_REDIRECT_URI;

  const clean = () => {
    jar.delete("sr_meta_oauth_state"); jar.delete("sr_meta_oauth_channel"); jar.delete("sr_meta_oauth_workspace");
  };
  const fail = (message: string) => {
    clean();
    const url = new URL("/dashboard/integrations", request.url);
    url.searchParams.set("connect_error", message.slice(0, 180));
    return NextResponse.redirect(url);
  };

  if (request.nextUrl.searchParams.has("error")) return fail("Meta authorization was cancelled or denied.");
  if (!state || state !== expectedState || !code || !channel || !workspaceId || !appId || !appSecret || !redirectUri) {
    return fail("OAuth state or configuration validation failed.");
  }

  try {
    const tokenUrl = new URL(`${GRAPH}/oauth/access_token`);
    tokenUrl.searchParams.set("client_id", appId);
    tokenUrl.searchParams.set("client_secret", appSecret);
    tokenUrl.searchParams.set("redirect_uri", redirectUri);
    tokenUrl.searchParams.set("code", code);
    const tokenResponse = await fetch(tokenUrl, { cache: "no-store" });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenData.access_token) throw new Error("Meta token exchange failed.");

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new Error("Session expired. Please sign in and connect again.");
    const { data: workspace, error: wsError } = await supabase.from("workspaces").select("id").eq("id", workspaceId).eq("owner_id", user.id).maybeSingle();
    if (wsError || !workspace) throw new Error("Workspace ownership check failed.");

    const pages = await graph<{data: Array<{id:string,name:string,access_token?:string,instagram_business_account?:{id:string}}>}>(`/me/accounts?fields=id,name,access_token,instagram_business_account`, tokenData.access_token);
    let saved = 0;

    for (const page of pages.data || []) {
      if (channel === "facebook" && page.access_token) {
        await saveConnectedChannelToken(workspaceId, { channel: "facebook", accountName: page.name, externalAccountId: page.id, accessToken: page.access_token, tokenExpiresAt: null, providerMetadata: { page_id: page.id } });
        saved++;
      }
      if (channel === "instagram" && page.instagram_business_account?.id && page.access_token) {
        await saveConnectedChannelToken(workspaceId, { channel: "instagram", accountName: page.name, externalAccountId: page.instagram_business_account.id, accessToken: page.access_token, tokenExpiresAt: null, providerMetadata: { instagram_account_id: page.instagram_business_account.id, page_id: page.id } });
        saved++;
      }
      if (channel === "whatsapp") {
        const businesses = await graph<{data:Array<{id:string,name:string}>}>(`/me/businesses?fields=id,name`, tokenData.access_token);
        for (const business of businesses.data || []) {
          const wabas = await graph<{data:Array<{id:string,name:string}>}>(`/${business.id}/owned_whatsapp_business_accounts?fields=id,name`, tokenData.access_token);
          for (const waba of wabas.data || []) {
            const phones = await graph<{data:Array<{id:string,display_phone_number?:string,verified_name?:string}>}>(`/${waba.id}/phone_numbers?fields=id,display_phone_number,verified_name`, tokenData.access_token);
            for (const phone of phones.data || []) {
              await saveConnectedChannelToken(workspaceId, { channel: "whatsapp", accountName: phone.verified_name || phone.display_phone_number || waba.name || business.name, externalAccountId: phone.id, accessToken: tokenData.access_token, tokenExpiresAt: null, providerMetadata: { waba_id: waba.id, business_id: business.id, display_phone_number: phone.display_phone_number } });
              saved++;
            }
          }
        }
      }
    }
    clean();
    const result = new URL("/dashboard/integrations", request.url);
    result.searchParams.set(saved ? "connected" : "connect_error", saved ? `${channel} connected` : "No eligible account found. Check Meta permissions and business assets.");
    return NextResponse.redirect(result);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Meta account connection failed.");
  }
}
