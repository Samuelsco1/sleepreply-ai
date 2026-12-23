"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import "./integrations.css";

type ConnectedChannel = {
  id: string;
  workspace_id: string;
  channel: string;
  channel_account_id: string | null;
  account_name: string | null;
  is_connected: boolean | null;
  is_enabled: boolean | null;
  created_at: string | null;
  provider_metadata?: Record<string, unknown> | null;
  token_expires_at?: string | null;
  last_verified_at?: string | null;
  connection_error?: string | null;
};



type MetaSdk = {
  init: (options: { appId: string; version: string; xfbml?: boolean; cookie?: boolean }) => void;
  login: (callback: (response: { authResponse?: { code?: string }; status?: string }) => void, options: Record<string, unknown>) => void;
};

declare global {
  interface Window {
    FB?: MetaSdk;
    fbAsyncInit?: () => void;
  }
}

const META_APP_ID = "1463449665771862";
const META_GRAPH_VERSION = "v24.0";
const META_WHATSAPP_CONFIG_ID = "2641879289658281";

type ChannelDefinition = {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  color: string;
  bg: string;
  available: boolean;
  setupNote?: string;
};

const CHANNELS: ChannelDefinition[] = [
  {
    id: "whatsapp",
    name: "WhatsApp Business",
    description: "Automate customer conversations, sales enquiries and support.",
    category: "Messaging",
    icon: "◉",
    color: "#159B63",
    bg: "#E7F8EF",
    available: true,
  },
  {
    id: "instagram",
    name: "Instagram",
    description: "Reply to Instagram direct messages with your AI assistant.",
    category: "Social",
    icon: "◎",
    color: "#C13584",
    bg: "#FCE8F3",
    available: true,
  },
  {
    id: "facebook",
    name: "Facebook Messenger",
    description: "Manage customer enquiries from your Facebook business page.",
    category: "Social",
    icon: "f",
    color: "#1877F2",
    bg: "#E8F1FF",
    available: true,
  },
  {
    id: "telegram",
    name: "Telegram",
    description: "Connect your Telegram bot for automated conversations.",
    category: "Messaging",
    icon: "➤",
    color: "#229ED9",
    bg: "#E5F5FD",
    available: true,
  },
  {
    id: "email",
    name: "Business Email",
    description: "Manage email enquiries and automate customer responses.",
    category: "Email",
    icon: "✉",
    color: "#6755D9",
    bg: "#EFECFF",
    available: false,
    setupNote: "Email provider integration is not configured yet.",
  },
  {
    id: "website",
    name: "Website Chat",
    description: "Add an AI-powered live chat assistant to your website.",
    category: "Web",
    icon: "▣",
    color: "#0D9488",
    bg: "#E1F7F4",
    available: false,
    setupNote: "Website chat installation is not configured yet.",
  },
  {
    id: "x",
    name: "X",
    description: "Prepare your workspace for X messaging automation.",
    category: "Social",
    icon: "𝕏",
    color: "#111827",
    bg: "#F0F0F0",
    available: false,
    setupNote: "X integration requires verified API access and webhook testing.",
  },
  {
    id: "tiktok",
    name: "TikTok",
    description: "Messaging integration for your TikTok business presence.",
    category: "Social",
    icon: "♪",
    color: "#111827",
    bg: "#F0F0F0",
    available: false,
    setupNote: "TikTok integration is currently disabled.",
  },
];

function normalizeChannel(channel: string) {
  return channel.toLowerCase().replace(/[\s-]+/g, "_");
}

function formatDate(date: string | null) {
  if (!date) return "Not verified";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not verified";

  return parsed.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({
  connected,
  enabled,
}: {
  connected: boolean;
  enabled: boolean;
}) {
  if (!connected) {
    return (
      <span className="status-badge status-disconnected">
        <span className="status-dot" />
        Not connected
      </span>
    );
  }

  if (!enabled) {
    return (
      <span className="status-badge status-disabled">
        <span className="status-dot" />
        Paused
      </span>
    );
  }

  return (
    <span className="status-badge status-connected">
      <span className="status-dot" />
      Connected
    </span>
  );
}

export default function IntegrationsPage() {
  const [channels, setChannels] = useState<ConnectedChannel[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All channels");
  const [notice, setNotice] = useState("");
  const [telegramModal, setTelegramModal] = useState(false);
  const [telegramToken, setTelegramToken] = useState("");
  const [connectingChannel, setConnectingChannel] = useState("");
  const [metaSdkReady, setMetaSdkReady] = useState(false);
  const [metaSignupData, setMetaSignupData] = useState<Record<string, unknown> | null>(null);

  const loadChannels = useCallback(async (refresh = false) => {
    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const supabase = createSupabaseBrowserClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please sign in to view your integrations.");
      }

      const { data: workspaces, error: workspaceError } = await supabase
        .from("workspaces")
        .select("id")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: true })
        .limit(1);

      const workspace = workspaces?.[0] ?? null;

      if (workspaceError) throw workspaceError;

      if (!workspace) {
        setChannels([]);
        return;
      }

      const { data, error: channelError } = await supabase
        .from("connected_channels_safe")
        .select(
          "id, workspace_id, channel, channel_account_id, account_name, is_connected, is_enabled, created_at, provider_metadata, token_expires_at, last_verified_at, connection_error"
        )
        .eq("workspace_id", workspace.id)
        .order("created_at", { ascending: false });

      if (channelError) {
        throw channelError;
      }

      setChannels((data ?? []) as ConnectedChannel[]);
    } catch (err) {
      console.error("Integrations load error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load integrations. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const initializeSdk = () => {
      if (!window.FB || cancelled) return false;
      try {
        window.FB.init({
          appId: META_APP_ID,
          version: META_GRAPH_VERSION,
          xfbml: false,
          cookie: true,
        });
        if (!cancelled) setMetaSdkReady(true);
        return true;
      } catch (sdkError) {
        console.error("Meta SDK initialization failed:", sdkError);
        if (!cancelled) setError("Meta SDK loaded but failed to initialize. Check the Meta App ID and SDK settings.");
        return false;
      }
    };

    if (initializeSdk()) return () => { cancelled = true; };

    window.fbAsyncInit = () => {
      initializeSdk();
    };

    let script = document.getElementById("facebook-jssdk") as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = "facebook-jssdk";
      script.src = "https://connect.facebook.net/en_US/sdk.js";
      script.async = true;
      script.defer = true;
      script.crossOrigin = "anonymous";
      script.onload = () => {
        // fbAsyncInit normally initializes the SDK. This is a safe fallback
        // for cases where the script was already present or the callback raced.
        if (!window.FB) {
          setError("Meta SDK script loaded, but the FB object was not created. Check browser extensions or network blocking.");
          return;
        }
        initializeSdk();
      };
      script.onerror = () => {
        if (!cancelled) setError("Unable to load Meta's Facebook SDK. Check your connection, ad blockers, and Content Security Policy.");
      };
      document.head.appendChild(script);
    } else {
      // Existing script tag may be loading or may have failed previously.
      const startedAt = Date.now();
      const poll = window.setInterval(() => {
        if (initializeSdk() || Date.now() - startedAt > 15000) {
          window.clearInterval(poll);
          if (!window.FB && !cancelled) {
            setError("Meta SDK did not become ready. Reload the page and check whether connect.facebook.net is blocked.");
          }
        }
      }, 250);
    }

    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const success = params.get("connected");
    const connectError = params.get("error");

    if (success) {
      setNotice(
        success === "whatsapp"
          ? "WhatsApp connected successfully."
          : success === "instagram"
            ? "Instagram connected successfully."
            : success === "facebook"
              ? "Facebook Messenger connected successfully."
              : "Channel connected successfully."
      );
      loadChannels(true);
      window.history.replaceState({}, "", window.location.pathname);
    } else if (connectError) {
      setError(connectError);
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [loadChannels]);

  const connectChannel = (channelId: string) => {
    if (channelId === "whatsapp" || channelId === "instagram" || channelId === "facebook") {
      const fb = window.FB;
      if (!fb || !metaSdkReady) {
        setError("Meta login SDK is not ready yet. Refresh the page and try again.");
        return;
      }

      setConnectingChannel(channelId);
      setError("");
      setNotice("");
      setMetaSignupData(null);

      let signupData: Record<string, unknown> | null = null;
      let resolveSignupData: ((data: Record<string, unknown>) => void) | null = null;
      const signupDataPromise = new Promise<Record<string, unknown>>((resolve) => {
        resolveSignupData = resolve;
      });

      const normalizeMetaEvent = (raw: unknown): Record<string, unknown> | null => {
        let parsed: any = raw;
        if (typeof parsed === "string") {
          try { parsed = JSON.parse(parsed); } catch { return null; }
        }
        if (!parsed || typeof parsed !== "object") return null;
        const data = parsed.data && typeof parsed.data === "object" ? parsed.data : parsed;
        const eventName = String(parsed.event ?? data.event ?? parsed.type ?? "").toUpperCase();
        const idsPresent = Boolean(
          data.waba_id || data.wabaId || data.whatsapp_business_account_id ||
          data.phone_number_id || data.phoneNumberId || data.page_id ||
          data.instagram_business_account_id || data.instagramAccountId
        );
        if (parsed.type === "WA_EMBEDDED_SIGNUP" || eventName.includes("FINISH") || idsPresent) {
          return { ...data, _metaEvent: eventName, _metaType: parsed.type };
        }
        return null;
      };

      const receiveSignupMessage = (event: MessageEvent) => {
        if (!["https://www.facebook.com", "https://web.facebook.com", "https://m.facebook.com"].includes(event.origin)) return;
        const data = normalizeMetaEvent(event.data);
        if (!data) return;
        signupData = { ...(signupData ?? {}), ...data };
        setMetaSignupData(signupData);
        resolveSignupData?.(signupData);
        console.info("Meta Embedded Signup event received:", data._metaEvent || data._metaType);
      };

      window.addEventListener("message", receiveSignupMessage);

      try {
        // Call FB.login synchronously from the click handler; callback must not be async.
        fb.login((response) => {
          void (async () => {
            const code = response.authResponse?.code;
            if (!code) {
              window.removeEventListener("message", receiveSignupMessage);
              setConnectingChannel("");
              setNotice(response.status === "not_authorized"
                ? "Meta authorization was not granted. Please approve the requested permissions and retry."
                : "Meta signup was cancelled or did not return an authorization code.");
              return;
            }

            try {
              // Meta can deliver the authorization callback before its signup postMessage.
              // Wait for the event data instead of sending an empty signupData object.
              const data = signupData ?? await Promise.race([
                signupDataPromise,
                new Promise<Record<string, unknown>>((resolve) =>
                  window.setTimeout(() => resolve({}), 25000)
                ),
              ]);
              window.removeEventListener("message", receiveSignupMessage);

              const pick = (...keys: string[]) => {
                for (const key of keys) {
                  const value = data[key];
                  if (typeof value === "string" && value.trim()) return value.trim();
                }
                return null;
              };

              const wabaId = pick("waba_id", "wabaId", "whatsapp_business_account_id", "whatsapp_business_account");
              const phoneNumberId = pick("phone_number_id", "phoneNumberId", "phone_number");
              const pageId = pick("page_id", "pageId");
              const instagramAccountId = pick("instagram_business_account_id", "instagramAccountId", "ig_user_id");

              if (channelId === "whatsapp" && (!wabaId || !phoneNumberId)) {
                const eventName = String(data._metaEvent || "no completion event");
                throw new Error(`Meta authorized SleepReply AI, but the signup event did not provide WABA ID and phone number ID (${eventName}). Check the Embedded Signup configuration and make sure the customer completes WhatsApp number registration, not just business asset sharing.`);
              }

              const completion = await fetch("/api/channels/connect/meta/embedded", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  channel: channelId,
                  code,
                  wabaId,
                  phoneNumberId,
                  pageId,
                  instagramAccountId,
                  accountName: pick("business_name", "businessName", "name", "verified_name"),
                  signupData: data,
                }),
              });
              const result = await completion.json().catch(() => ({}));
              if (!completion.ok) throw new Error(result.error || "Meta account connection could not be completed.");
              setNotice(`${channelId === "whatsapp" ? "WhatsApp Business" : channelId === "instagram" ? "Instagram" : "Facebook Messenger"} connected. Refreshing channels…`);
              await loadChannels(true);
            } catch (err) {
              window.removeEventListener("message", receiveSignupMessage);
              setError(err instanceof Error ? err.message : "Meta account connection failed.");
            } finally {
              setConnectingChannel("");
              setMetaSignupData(null);
            }
          })();
        }, {
          config_id: META_WHATSAPP_CONFIG_ID,
          response_type: "code",
          override_default_response_type: true,
          extras: {
            setup: {},
            featureType: channelId === "whatsapp" ? "whatsapp_business_app_onboarding" : channelId,
            sessionInfoVersion: "3",
          },
        });
      } catch (sdkError) {
        window.removeEventListener("message", receiveSignupMessage);
        console.error("FB.login threw an error:", sdkError);
        setConnectingChannel("");
        setError(`Meta popup could not be opened: ${sdkError instanceof Error ? sdkError.message : "SDK login failed"}. Check browser popup settings and Meta app configuration.`);
      }

      window.setTimeout(() => window.removeEventListener("message", receiveSignupMessage), 180000);
      return;
    }

    if (channelId === "telegram") {
      setTelegramModal(true);
      return;
    }

    const channel = CHANNELS.find((item) => item.id === channelId);
    setNotice(channel?.setupNote || `${channel?.name ?? "This channel"} setup is not available yet.`);
  };

  const submitTelegramConnection = async () => {
    const token = telegramToken.trim();
    if (!token) {
      setNotice("Enter your Telegram bot token to continue.");
      return;
    }

    setConnectingChannel("telegram");
    setError("");
    setNotice("");

    try {
      const connectResponse = await fetch("/api/channels/connect/telegram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ botToken: token }),
      });
      const connectResult = await connectResponse.json().catch(() => ({}));

      if (!connectResponse.ok) {
        throw new Error(connectResult.error || "Telegram bot connection failed.");
      }

      const webhookResponse = await fetch("/api/channels/connect/telegram/webhook", {
        method: "POST",
      });
      const webhookResult = await webhookResponse.json().catch(() => ({}));

      setTelegramModal(false);
      setTelegramToken("");
      await loadChannels(true);

      if (!webhookResponse.ok) {
        setNotice(
          `Telegram bot was connected, but webhook setup failed: ${
            webhookResult.error || "Please check your public app URL and try webhook setup again."
          }`
        );
      } else {
        setNotice("Telegram bot connected and webhook registered successfully.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to connect Telegram.");
    } finally {
      setConnectingChannel("");
    }
  };


  const getChannelRecord = (channelId: string) => {
    return channels.find(
      (record) => normalizeChannel(record.channel) === channelId
    );
  };

  const connectedCount = channels.filter(
    (channel) => channel.is_connected && channel.is_enabled
  ).length;

  const pausedCount = channels.filter(
    (channel) => channel.is_connected && !channel.is_enabled
  ).length;

  const filteredChannels = CHANNELS.filter((channel) => {
    const record = getChannelRecord(channel.id);
    const connected = Boolean(record?.is_connected);
    const enabled = Boolean(record?.is_enabled);

    const matchesSearch =
      channel.name.toLowerCase().includes(search.toLowerCase()) ||
      channel.description.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "All channels" ||
      (filter === "Connected" && connected && enabled) ||
      (filter === "Not connected" && !connected) ||
      (filter === "Paused" && connected && !enabled);

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="sr-integrations integrations-page">
      <style jsx>{`
        .integrations-page {
          min-height: 100vh;
          background: #f7f8fc;
          color: #17182b;
          padding: 34px;
          font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont,
            "Segoe UI", sans-serif;
        }

        .page-shell {
          max-width: 1320px;
          margin: 0 auto;
        }

        .topline {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 30px;
        }

        .breadcrumb {
          font-size: 13px;
          color: #8a8ca3;
          margin-bottom: 12px;
        }

        .breadcrumb span {
          color: #6d55df;
          font-weight: 600;
        }

        h1 {
          font-size: 31px;
          letter-spacing: -1.1px;
          font-weight: 750;
          margin: 0;
        }

        .subtitle {
          color: #77798e;
          font-size: 14px;
          margin-top: 9px;
          line-height: 1.7;
        }

        .refresh-button {
          border: 1px solid #e5e5ef;
          background: #fff;
          border-radius: 11px;
          padding: 11px 16px;
          color: #37364d;
          font-weight: 600;
          cursor: pointer;
          font-size: 13px;
        }

        .refresh-button:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .overview {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 27px;
        }

        .stat-card {
          background: #fff;
          border: 1px solid #ececf4;
          border-radius: 17px;
          padding: 23px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          box-shadow: 0 3px 15px rgba(32, 30, 72, 0.025);
        }

        .stat-label {
          color: #85869a;
          font-size: 13px;
          margin-bottom: 12px;
        }

        .stat-number {
          font-size: 29px;
          font-weight: 750;
          letter-spacing: -0.8px;
        }

        .stat-icon {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          display: grid;
          place-items: center;
          font-size: 21px;
          background: #efecff;
          color: #6d55df;
        }

        .section-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          margin: 30px 0 18px;
        }

        .section-header h2 {
          margin: 0;
          font-size: 20px;
          font-weight: 750;
          letter-spacing: -0.5px;
        }

        .section-header p {
          color: #85869a;
          font-size: 13px;
          margin: 7px 0 0;
        }

        .toolbar {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .search {
          flex: 1;
          min-width: 200px;
          background: white;
          border: 1px solid #e7e7f0;
          border-radius: 11px;
          padding: 12px 15px;
          outline: none;
          font-size: 13px;
        }

        .search:focus {
          border-color: #8c78e8;
          box-shadow: 0 0 0 3px #efecff;
        }

        .filter {
          border: 1px solid #e7e7f0;
          background: white;
          border-radius: 11px;
          padding: 12px 15px;
          color: #4d4c63;
          font-size: 13px;
          outline: none;
        }

        .channel-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        .channel-card {
          background: #fff;
          border: 1px solid #ececf4;
          border-radius: 17px;
          padding: 22px;
          box-shadow: 0 3px 15px rgba(32, 30, 72, 0.025);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .channel-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 28px rgba(32, 30, 72, 0.06);
        }

        .channel-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 15px;
        }

        .channel-brand {
          display: flex;
          gap: 15px;
          align-items: center;
        }

        .channel-icon {
          width: 49px;
          height: 49px;
          border-radius: 15px;
          display: grid;
          place-items: center;
          font-size: 23px;
          font-weight: 750;
          flex-shrink: 0;
        }

        .channel-name {
          font-size: 16px;
          font-weight: 750;
          margin: 0 0 5px;
        }

        .channel-category {
          font-size: 12px;
          color: #89899d;
        }

        .status-badge {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 11px;
          font-weight: 650;
          border-radius: 20px;
          padding: 7px 10px;
          white-space: nowrap;
        }

        .status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
        }

        .status-connected {
          color: #16834f;
          background: #e9f8ef;
        }

        .status-connected .status-dot {
          background: #20a465;
        }

        .status-disconnected {
          color: #74758b;
          background: #f0f0f5;
        }

        .status-disconnected .status-dot {
          background: #9b9caf;
        }

        .status-disabled {
          color: #a36c12;
          background: #fff5df;
        }

        .status-disabled .status-dot {
          background: #d69a2e;
        }

        .channel-description {
          font-size: 13px;
          color: #77798e;
          line-height: 1.7;
          margin: 20px 0;
          min-height: 44px;
        }

        .channel-footer {
          border-top: 1px solid #f0f0f5;
          padding-top: 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
        }

        .account-info {
          font-size: 12px;
          color: #85869a;
          line-height: 1.7;
          min-width: 0;
        }

        .account-info strong {
          display: block;
          color: #49485e;
          font-weight: 600;
          overflow-wrap: anywhere;
        }

        .connect-button {
          background: #6d55df;
          color: white;
          border: none;
          border-radius: 10px;
          padding: 10px 15px;
          font-size: 12px;
          font-weight: 650;
          cursor: pointer;
          white-space: nowrap;
        }

        .connect-button:hover {
          background: #5b43ca;
        }

        .setup-button {
          background: #f0edff;
          color: #6d55df;
          border: none;
          border-radius: 10px;
          padding: 10px 15px;
          font-size: 12px;
          font-weight: 650;
          cursor: pointer;
          white-space: nowrap;
        }

        .notice {
          margin-bottom: 20px;
          padding: 14px 16px;
          background: #f0edff;
          border: 1px solid #e0d9ff;
          color: #5847b2;
          border-radius: 12px;
          font-size: 13px;
          line-height: 1.6;
        }

        .error {
          padding: 16px;
          background: #fff0f0;
          border: 1px solid #ffd6d6;
          color: #a52d2d;
          border-radius: 12px;
          margin-bottom: 20px;
          font-size: 13px;
        }

        .empty {
          padding: 50px 20px;
          text-align: center;
          background: #fff;
          border: 1px solid #ececf4;
          border-radius: 17px;
          color: #77798e;
        }

        .empty h3 {
          color: #34334a;
          margin: 0 0 8px;
        }

        .bottom-note {
          margin-top: 28px;
          background: #fff;
          border: 1px solid #ececf4;
          border-radius: 16px;
          padding: 22px;
          display: flex;
          align-items: flex-start;
          gap: 15px;
        }

        .note-icon {
          width: 40px;
          height: 40px;
          display: grid;
          place-items: center;
          background: #f0edff;
          color: #6d55df;
          border-radius: 12px;
          flex-shrink: 0;
        }

        .bottom-note h3 {
          margin: 0 0 7px;
          font-size: 14px;
        }

        .bottom-note p {
          margin: 0;
          color: #77798e;
          font-size: 13px;
          line-height: 1.7;
        }

        @media (max-width: 900px) {
          .integrations-page {
            padding: 25px 20px;
          }

          .channel-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .integrations-page {
            padding: 20px 14px;
          }

          .topline {
            align-items: flex-start;
          }

          h1 {
            font-size: 26px;
          }

          .overview {
            grid-template-columns: 1fr;
            gap: 12px;
          }

          .stat-card {
            padding: 18px;
          }

          .section-header {
            align-items: flex-start;
          }

          .channel-card {
            padding: 17px;
          }

          .channel-top {
            flex-direction: column;
          }

          .channel-footer {
            align-items: flex-start;
            flex-direction: column;
          }

          .connect-button,
          .setup-button {
            width: 100%;
          }

          .refresh-button {
            padding: 10px;
          }
        }
      `}</style>

      <div className="page-shell">
        <div className="topline">
          <div>
            <div className="breadcrumb">
              Dashboard / <span>Integrations</span>
            </div>

            <h1>Integrations</h1>

            <p className="subtitle">
              Connect your messaging channels and bring every customer
              conversation into your workspace.
            </p>
          </div>

          <button
            className="refresh-button"
            onClick={() => loadChannels(true)}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing..." : "↻ Refresh"}
          </button>
        </div>

        {notice && (
          <div className="notice">
            {notice}
            <button
              onClick={() => setNotice("")}
              style={{
                float: "right",
                border: "none",
                background: "transparent",
                cursor: "pointer",
                color: "inherit",
              }}
            >
              ✕
            </button>
          </div>
        )}

        {error && (
          <div className="error">
            <strong>Unable to load your integrations.</strong>
            <p style={{ marginBottom: 0 }}>{error}</p>
            <button
              className="refresh-button"
              style={{ marginTop: 12 }}
              onClick={() => loadChannels(true)}
            >
              Try again
            </button>
          </div>
        )}

        <div className="overview">
          <div className="stat-card">
            <div>
              <div className="stat-label">Active integrations</div>
              <div className="stat-number">
                {loading ? "—" : connectedCount}
              </div>
            </div>
            <div className="stat-icon">◉</div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-label">Paused integrations</div>
              <div className="stat-number">
                {loading ? "—" : pausedCount}
              </div>
            </div>
            <div
              className="stat-icon"
              style={{ background: "#FFF4DF", color: "#B77C19" }}
            >
              Ⅱ
            </div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-label">Listed channels</div>
              <div className="stat-number">{CHANNELS.filter((channel) => channel.available).length}</div>
            </div>
            <div
              className="stat-icon"
              style={{ background: "#E6F6F4", color: "#159B8B" }}
            >
              +
            </div>
          </div>
        </div>

        <div className="section-header">
          <div>
            <h2>Your channels</h2>
            <p>Manage your connected messaging platforms.</p>
          </div>
        </div>

        <div className="toolbar">
          <input
            className="search"
            placeholder="Search channels..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option>All channels</option>
            <option>Connected</option>
            <option>Not connected</option>
            <option>Paused</option>
          </select>
        </div>

        {loading ? (
          <div className="empty">
            <p>Loading your channel integrations...</p>
          </div>
        ) : filteredChannels.length === 0 ? (
          <div className="empty">
            <h3>No channels found</h3>
            <p>Try changing your search or status filter.</p>
          </div>
        ) : (
          <div className="channel-grid">
            {filteredChannels.map((channel) => {
              const record = getChannelRecord(channel.id);
              const connected = Boolean(record?.is_connected);
              const enabled = Boolean(record?.is_enabled);

              return (
                <div className="channel-card" key={channel.id}>
                  <div className="channel-top">
                    <div className="channel-brand">
                      <div
                        className="channel-icon"
                        style={{
                          color: channel.color,
                          background: channel.bg,
                        }}
                      >
                        {channel.icon}
                      </div>

                      <div>
                        <h3 className="channel-name">{channel.name}</h3>
                        <div className="channel-category">
                          {channel.category}
                        </div>
                      </div>
                    </div>

                    <StatusBadge connected={connected} enabled={enabled} />
                  </div>

                  <p className="channel-description">
                    {channel.description}
                  </p>

                  {record?.connection_error && (
                    <div
                      style={{
                        fontSize: 12,
                        color: "#A52D2D",
                        background: "#FFF0F0",
                        padding: 10,
                        borderRadius: 8,
                        marginBottom: 14,
                      }}
                    >
                      Connection issue: {record.connection_error}
                    </div>
                  )}

                  <div className="channel-footer">
                    <div className="account-info">
                      {connected ? (
                        <>
                          Connected account
                          <strong>
                            {record?.account_name ||
                              record?.channel_account_id ||
                              "Account connected"}
                          </strong>
                          Last verified:{" "}
                          {formatDate(record?.last_verified_at ?? null)}
                        </>
                      ) : channel.available ? (
                        <>
                          Connection status
                          <strong>No account connected</strong>
                        </>
                      ) : (
                        <>
                          Integration status
                          <strong>Setup not available</strong>
                        </>
                      )}
                    </div>

                    {connected ? (
                      <Link
                        href="/dashboard/settings"
                        className="setup-button"
                        style={{ textDecoration: "none" }}
                      >
                        Manage
                      </Link>
                    ) : (
                      <button
                        className={
                          channel.available
                            ? "connect-button"
                            : "setup-button"
                        }
                        onClick={() => connectChannel(channel.id)}
                        disabled={connectingChannel === channel.id || (channel.id !== "telegram" && ["whatsapp", "instagram", "facebook"].includes(channel.id) && !metaSdkReady)}
                      >
                        {connectingChannel === channel.id ? "Connecting…" : channel.available ? "Connect channel" : "Coming soon"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {telegramModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="telegram-connect-title"
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 1000,
              background: "rgba(20, 18, 40, 0.48)",
              display: "grid",
              placeItems: "center",
              padding: 18,
            }}
            onClick={(event) => {
              if (event.target === event.currentTarget && !connectingChannel) {
                setTelegramModal(false);
              }
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: 460,
                background: "#fff",
                borderRadius: 18,
                padding: 25,
                boxShadow: "0 20px 60px rgba(0,0,0,.18)",
              }}
            >
              <h2 id="telegram-connect-title" style={{ margin: "0 0 8px", fontSize: 21 }}>
                Connect Telegram Bot
              </h2>
              <p style={{ color: "#77798e", fontSize: 13, lineHeight: 1.7, marginBottom: 18 }}>
                Paste your bot token from BotFather. The app will validate it and register the webhook securely.
              </p>
              <input
                type="password"
                autoComplete="off"
                value={telegramToken}
                onChange={(event) => setTelegramToken(event.target.value)}
                placeholder="Telegram bot token"
                aria-label="Telegram bot token"
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  border: "1px solid #e7e7f0",
                  borderRadius: 11,
                  padding: "13px 14px",
                  fontSize: 14,
                  outlineColor: "#8c78e8",
                  marginBottom: 17,
                }}
              />
              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="refresh-button"
                  disabled={Boolean(connectingChannel)}
                  onClick={() => setTelegramModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="connect-button"
                  disabled={Boolean(connectingChannel)}
                  onClick={submitTelegramConnection}
                  style={{ opacity: connectingChannel ? 0.65 : 1 }}
                >
                  {connectingChannel ? "Connecting..." : "Connect bot"}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="bottom-note">
          <div className="note-icon">✦</div>

          <div>
            <h3>Secure channel connections</h3>
            <p>
              This workspace should use official provider APIs and secure
              server-side token storage. Connecting a channel requires the
              provider&apos;s authorization and webhook configuration.
              Never paste your channel access tokens into this dashboard. Meta connections launch Embedded Signup; server-side completion must exchange the authorization code and securely save the account details for each workspace.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}