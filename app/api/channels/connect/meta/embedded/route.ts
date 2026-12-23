import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { saveConnectedChannelToken } from "@/lib/social/save-connected-channel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GRAPH_VERSION = process.env.META_GRAPH_API_VERSION || "v27.0";

type JsonRecord = Record<string, unknown>;

type EmbeddedSignupBody = {
  channel?: "whatsapp" | "instagram" | "facebook";
  code?: string;
  wabaId?: string;
  phoneNumberId?: string;
  pageId?: string;
  instagramAccountId?: string;
  accountName?: string;
  signupData?: JsonRecord | null;
  eventData?: JsonRecord | null;
  sessionInfo?: JsonRecord | null;
};

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
}

function firstString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

/**
 * Meta has returned Embedded Signup identifiers under slightly different
 * wrappers depending on the SDK/configuration. Normalize all supported
 * shapes here instead of requiring one exact browser payload structure.
 */
function normalizeSignupData(body: EmbeddedSignupBody) {
  const root = asRecord(body.signupData);
  const event = asRecord(body.eventData);
  const session = asRecord(body.sessionInfo);

  const nestedData = asRecord(root.data);
  const nestedEventData = asRecord(root.eventData);
  const nestedSession = asRecord(root.sessionInfo);
  const eventNestedData = asRecord(event.data);
  const sessionNestedData = asRecord(session.data);

  const records = [
    body as JsonRecord,
    root,
    nestedData,
    nestedEventData,
    asRecord(root.response),
    event,
    eventNestedData,
    nestedSession,
    session,
    sessionNestedData,
  ];

  const pick = (...keys: string[]) =>
    firstString(...records.flatMap((record) => keys.map((key) => record[key])));

  return {
    wabaId: firstString(body.wabaId, pick(
      "waba_id",
      "wabaId",
      "whatsapp_business_account_id",
      "whatsappBusinessAccountId",
      "business_account_id",
    )),
    phoneNumberId: firstString(body.phoneNumberId, pick(
      "phone_number_id",
      "phoneNumberId",
      "business_phone_number_id",
      "businessPhoneNumberId",
    )),
    pageId: firstString(body.pageId, pick("page_id", "pageId")),
    instagramAccountId: firstString(
      body.instagramAccountId,
      pick("instagram_business_account_id", "instagramAccountId", "instagram_account_id"),
    ),
    accountName: firstString(body.accountName, pick("business_name", "businessName", "name")),
    raw: { signupData: root, eventData: event, sessionInfo: session },
  };
}

async function graphGet<T>(path: string, token: string): Promise<T> {
  const url = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/${path}`);
  url.searchParams.set("access_token", token);

  const response = await fetch(url, { method: "GET", cache: "no-store" });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof data?.error?.message === "string"
        ? data.error.message
        : "Meta Graph API request failed.";
    throw new Error(message);
  }

  return data as T;
}

async function exchangeCode(
  code: string,
): Promise<{ access_token: string; expires_in?: number }> {
  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;

  if (!appId || !appSecret) {
    throw new Error("Meta app credentials are missing from server environment.");
  }

  const url = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token`);
  url.searchParams.set("client_id", appId);
  url.searchParams.set("client_secret", appSecret);
  url.searchParams.set("code", code);

  const response = await fetch(url, { method: "GET", cache: "no-store" });
  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.access_token) {
    throw new Error(
      typeof data?.error?.message === "string"
        ? data.error.message
        : "Meta authorization code could not be exchanged.",
    );
  }

  return data as { access_token: string; expires_in?: number };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as EmbeddedSignupBody;
    const channel = body.channel;
    const code = body.code?.trim();

    if (!code || !channel || !["whatsapp", "instagram", "facebook"].includes(channel)) {
      return NextResponse.json(
        { error: "Provide a valid channel and Meta authorization code." },
        { status: 400 },
      );
    }

    const identifiers = normalizeSignupData(body);

    const supabase = await createSupabaseServerClient();
    const { data: auth, error: authError } = await supabase.auth.getUser();

    if (authError || !auth.user) {
      return NextResponse.json(
        { error: "Sign in before connecting a Meta account." },
        { status: 401 },
      );
    }

    // Resolve the signed-in user's owned workspace; never trust a workspace ID from the browser.
    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id")
      .eq("owner_id", auth.user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (workspaceError || !workspace) {
      return NextResponse.json(
        { error: "Could not find a workspace owned by this account." },
        { status: 403 },
      );
    }

    const token = await exchangeCode(code);
    let accountId = "";
    let accountName = identifiers.accountName;
    let metadata: Record<string, unknown> = {
      provider: "meta",
      signup_method: "embedded_signup",
      connected_by_user_id: auth.user.id,
    };

    if (channel === "whatsapp") {
      const wabaId = identifiers.wabaId;
      const phoneNumberId = identifiers.phoneNumberId;

      if (!wabaId || !phoneNumberId) {
        return NextResponse.json(
          {
            error:
              "Meta authorization succeeded, but the signup payload is missing waba_id and phone_number_id. Ensure the frontend waits for the WA_EMBEDDED_SIGNUP FINISH event and sends its data as signupData/eventData.",
            receivedSignupKeys: Object.keys(identifiers.raw.signupData),
            receivedEventKeys: Object.keys(identifiers.raw.eventData),
            receivedSessionInfoKeys: Object.keys(identifiers.raw.sessionInfo),
            receivedWabaId: Boolean(wabaId),
            receivedPhoneNumberId: Boolean(phoneNumberId),
          },
          { status: 400 },
        );
      }

      const phone = await graphGet<{
        display_phone_number?: string;
        verified_name?: string;
      }>(
        `${phoneNumberId}?fields=display_phone_number,verified_name`,
        token.access_token,
      );

      accountId = phoneNumberId;
      accountName =
        accountName ||
        phone.verified_name ||
        phone.display_phone_number ||
        `WhatsApp ${phoneNumberId}`;

      metadata = {
        ...metadata,
        waba_id: wabaId,
        phone_number_id: phoneNumberId,
        display_phone_number: phone.display_phone_number || null,
        verified_name: phone.verified_name || null,
        embedded_signup_data: identifiers.raw,
      };
    } else if (channel === "facebook") {
      const pageId = identifiers.pageId;

      if (!pageId) {
        return NextResponse.json(
          { error: "Meta signup did not return a Facebook Page ID." },
          { status: 400 },
        );
      }

      const page = await graphGet<{ name?: string }>(
        `${pageId}?fields=name`,
        token.access_token,
      );

      accountId = pageId;
      accountName = accountName || page.name || `Facebook Page ${pageId}`;
      metadata = { ...metadata, page_id: pageId, embedded_signup_data: identifiers.raw };
    } else {
      const instagramAccountId = identifiers.instagramAccountId;

      if (!instagramAccountId) {
        return NextResponse.json(
          { error: "Meta signup did not return an Instagram account ID." },
          { status: 400 },
        );
      }

      const instagram = await graphGet<{ username?: string; name?: string }>(
        `${instagramAccountId}?fields=username,name`,
        token.access_token,
      );

      accountId = instagramAccountId;
      accountName =
        accountName ||
        instagram.username ||
        instagram.name ||
        `Instagram ${instagramAccountId}`;

      metadata = {
        ...metadata,
        instagram_account_id: instagramAccountId,
        embedded_signup_data: identifiers.raw,
      };
    }

    const saved = await saveConnectedChannelToken(workspace.id, {
      channel,
      accountName,
      externalAccountId: accountId,
      accessToken: token.access_token,
      tokenExpiresAt: token.expires_in
        ? new Date(Date.now() + token.expires_in * 1000).toISOString()
        : null,
      providerMetadata: metadata,
    });

    return NextResponse.json({ success: true, channel: saved });
  } catch (error) {
    // Never log or return access tokens or the full provider response.
    const message =
      error instanceof Error ? error.message : "Meta channel connection failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
