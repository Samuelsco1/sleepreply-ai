"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertCircle, Bot, CheckCircle2, Clock3, Headphones,
  Loader2, MessageCircle, Pause, Play, RefreshCw, ShieldCheck,
  Sparkles, UserRound, Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import "./automation.css";

type AIMode = "full_auto" | "suggestions_only" | "outside_hours";

type AISettings = {
  id?: string;
  workspace_id: string;
  business_name?: string | null;
  business_description?: string | null;
  brand_voice?: string | null;
  system_instructions?: string | null;
  ai_mode: AIMode;
};

type Conversation = {
  id: string;
  workspace_id: string;
  customer_id: string;
  channel: string;
  status: string;
  ai_enabled: boolean;
  human_takeover: boolean;
  last_message_at: string | null;
  created_at: string;
};

type ConversationControlPatch = Pick<
  Conversation,
  "ai_enabled" | "human_takeover" | "status"
>;

type Channel = { channel: string; status?: string; is_active?: boolean };

const DEFAULT_SETTINGS: AISettings = {
  workspace_id: "",
  business_name: "",
  business_description: "",
  brand_voice: "Friendly and professional",
  system_instructions:
    "Reply naturally and accurately using verified business information. Never invent prices, availability, payment confirmations, delivery promises, or refund policies. Escalate uncertain or sensitive requests to a human.",
  ai_mode: "full_auto",
};

function channelName(channel: string) {
  const names: Record<string, string> = {
    whatsapp: "WhatsApp",
    instagram: "Instagram",
    facebook: "Messenger",
    telegram: "Telegram",
    email: "Email",
    webchat: "Website chat",
  };
  return names[channel?.toLowerCase()] || channel || "Messaging channel";
}

function timeAgo(value: string | null) {
  if (!value) return "No recent activity";
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - new Date(value).getTime()) / 60000)
  );
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

export default function AutomationPage() {
  const [supabase] = useState(() => createClient());
  const [workspaceId, setWorkspaceId] = useState("");
  const [settings, setSettings] = useState<AISettings>(DEFAULT_SETTINGS);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingMode, setSavingMode] = useState(false);
  const [busyConversation, setBusyConversation] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!auth.user) throw new Error("Your session expired. Please sign in again.");

      const { data: workspace, error: workspaceError } = await supabase
        .from("workspaces")
        .select("id")
        .eq("owner_id", auth.user.id)
        .maybeSingle();

      if (workspaceError) throw workspaceError;
      if (!workspace) throw new Error("No workspace found for this account.");
      setWorkspaceId(workspace.id);

      const [settingsResult, conversationResult, channelResult] =
        await Promise.all([
          supabase
            .from("ai_settings")
            .select("*")
            .eq("workspace_id", workspace.id)
            .maybeSingle(),
          supabase
            .from("conversations")
            .select(
              "id,workspace_id,customer_id,channel,status,ai_enabled,human_takeover,last_message_at,created_at"
            )
            .eq("workspace_id", workspace.id)
            .order("last_message_at", { ascending: false })
            .limit(100),
          supabase
            .from("connected_channels_safe")
            .select("channel,status,is_active")
            .eq("workspace_id", workspace.id),
        ]);

      if (settingsResult.error) throw settingsResult.error;
      if (conversationResult.error) throw conversationResult.error;

      if (channelResult.error) {
        const fallback = await supabase
          .from("connected_channels_safe")
          .select("channel")
          .eq("workspace_id", workspace.id);
        if (fallback.error) throw fallback.error;
        setChannels((fallback.data || []) as Channel[]);
      } else {
        setChannels((channelResult.data || []) as Channel[]);
      }

      const loadedSettings: AISettings = {
        ...DEFAULT_SETTINGS,
        ...(settingsResult.data || {}),
        workspace_id: workspace.id,
        ai_mode: (settingsResult.data?.ai_mode || DEFAULT_SETTINGS.ai_mode) as AIMode,
      };
      setSettings(loadedSettings);
      setConversations((conversationResult.data || []) as Conversation[]);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not load AI auto-reply dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const aiOn = settings.ai_mode === "full_auto";
  const activeChats = conversations.filter((c) => c.status !== "closed");
  const aiHandling = activeChats.filter(
    (c) => c.ai_enabled && !c.human_takeover
  );
  const humanChats = activeChats.filter(
    (c) => c.human_takeover || !c.ai_enabled
  );
  const connectedNames = useMemo(
    () => [...new Set(channels.map((c) => channelName(c.channel)))],
    [channels]
  );

  async function toggleAI() {
    if (!workspaceId || savingMode) return;

    const nextMode: AIMode = aiOn ? "suggestions_only" : "full_auto";
    setSavingMode(true);
    setError("");

    try {
      const next: AISettings = {
        ...settings,
        workspace_id: workspaceId,
        ai_mode: nextMode,
      };

      const { error: saveError } = await supabase
        .from("ai_settings")
        .upsert(next, { onConflict: "workspace_id" });

      if (saveError) throw saveError;

      setSettings(next);
      setNotice(
        aiOn
          ? "Auto-reply paused. Incoming messages will be saved for manual handling."
          : "AI auto-reply is enabled. Incoming messages can be answered automatically."
      );
      window.setTimeout(() => setNotice(""), 4500);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not update auto-reply mode."
      );
    } finally {
      setSavingMode(false);
    }
  }

  async function setConversationAI(
    conversation: Conversation,
    enable: boolean
  ) {
    setBusyConversation(conversation.id);
    setError("");

    try {
      const patch: ConversationControlPatch = enable
        ? { ai_enabled: true, human_takeover: false, status: "open" }
        : { ai_enabled: false, human_takeover: true, status: "needs_human" };

      const { error: updateError } = await supabase
        .from("conversations")
        .update(patch)
        .eq("id", conversation.id)
        .eq("workspace_id", workspaceId);

      if (updateError) throw updateError;

      setConversations((current) =>
        current.map((c) => (c.id === conversation.id ? { ...c, ...patch } : c))
      );
      setNotice(
        enable
          ? "AI resumed for this conversation."
          : "Human takeover enabled. AI is paused for this conversation."
      );
      window.setTimeout(() => setNotice(""), 4000);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not update conversation control."
      );
    } finally {
      setBusyConversation("");
    }
  }

  if (loading) {
    return (
      <main className="sr-auto-reply-page sr-auto-loading">
        <Loader2 className="sr-auto-spin" size={30} />
        <p>Loading your AI reply center…</p>
      </main>
    );
  }

  return (
    <main className="sr-auto-reply-page">
      {error && (
        <div className="sr-auto-alert sr-auto-alert-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}
      {notice && (
        <div className="sr-auto-alert sr-auto-alert-success">
          <CheckCircle2 size={18} />
          {notice}
        </div>
      )}

      <header className="sr-auto-hero">
        <div className="sr-auto-hero-copy">
          <span className="sr-auto-eyebrow">
            <Sparkles size={15} /> AI MESSAGE WORKSPACE
          </span>
          <h1>AI Auto-Reply</h1>
          <p>
            SleepReply answers incoming customer messages automatically, keeps
            conversations moving, and hands over to your team when a human is
            needed.
          </p>
          <div className="sr-auto-live-label">
            <span className={aiOn ? "sr-auto-live-dot" : "sr-auto-live-dot is-off"} />
            {aiOn ? "Automatic replies enabled" : "Automatic replies paused"}
          </div>
        </div>

        <div className={`sr-auto-toggle-card ${aiOn ? "is-on" : "is-off"}`}>
          <div className="sr-auto-toggle-top">
            <div className="sr-auto-toggle-icon">
              <Bot size={25} />
            </div>
            <span className={`sr-auto-pill ${aiOn ? "pill-on" : "pill-off"}`}>
              {aiOn ? "LIVE" : "PAUSED"}
            </span>
          </div>
          <h2>{aiOn ? "AI is replying" : "AI reply is paused"}</h2>
          <p>
            {aiOn
              ? "New customer messages can receive instant AI responses."
              : "Messages are saved, but the assistant will not auto-send replies."}
          </p>
          <button
            type="button"
            className={`sr-auto-main-button ${aiOn ? "button-pause" : "button-start"}`}
            onClick={toggleAI}
            disabled={savingMode}
          >
            {savingMode ? (
              <Loader2 className="sr-auto-spin" size={17} />
            ) : aiOn ? (
              <Pause size={17} />
            ) : (
              <Play size={17} />
            )}
            {savingMode
              ? "Saving…"
              : aiOn
                ? "Pause auto-reply"
                : "Turn on auto-reply"}
          </button>
        </div>
      </header>

      <section className="sr-auto-stats">
        <article className="sr-auto-stat">
          <div className="stat-icon violet"><MessageCircle /></div>
          <span>Open conversations</span>
          <strong>{activeChats.length}</strong>
          <small>Customer conversations in progress</small>
        </article>
        <article className="sr-auto-stat">
          <div className="stat-icon green"><Zap /></div>
          <span>AI-enabled chats</span>
          <strong>{aiHandling.length}</strong>
          <small>Currently allowed to receive AI replies</small>
        </article>
        <article className="sr-auto-stat">
          <div className="stat-icon amber"><Headphones /></div>
          <span>Human handover</span>
          <strong>{humanChats.length}</strong>
          <small>Conversations assigned to a person</small>
        </article>
        <article className="sr-auto-stat">
          <div className="stat-icon blue"><Activity /></div>
          <span>Connected channels</span>
          <strong>{channels.length}</strong>
          <small>
            {connectedNames.length
              ? connectedNames.join(" · ")
              : "Connect a messaging channel to begin"}
          </small>
        </article>
      </section>

      <section className="sr-auto-how">
        <div className="sr-auto-section-icon"><Sparkles size={22} /></div>
        <div>
          <h2>Automatic by default</h2>
          <p>
            No triggers, rule builders, or workflow setup. Once a supported
            messaging channel is connected and auto-reply is enabled, the
            server-side assistant can respond to incoming messages using your
            saved business details and knowledge base.
          </p>
        </div>
        <div className="sr-auto-how-badge">
          <CheckCircle2 size={16} /> Ready to assist
        </div>
      </section>

      <section className="sr-auto-conversations">
        <div className="sr-auto-section-heading">
          <div>
            <span className="sr-auto-eyebrow">CONTROL CENTER</span>
            <h2>Conversation control</h2>
            <p>
              Pause AI for an individual conversation or let it resume handling
              replies.
            </p>
          </div>
          <button
            type="button"
            className="sr-auto-refresh"
            onClick={() => void loadDashboard()}
          >
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        {activeChats.length === 0 ? (
          <div className="sr-auto-empty">
            <div><MessageCircle size={25} /></div>
            <h3>No active conversations yet</h3>
            <p>
              When customers message one of your connected channels,
              conversations will appear here.
            </p>
          </div>
        ) : (
          <div className="sr-auto-chat-list">
            {activeChats.map((chat) => {
              const human = chat.human_takeover || !chat.ai_enabled;
              return (
                <article className="sr-auto-chat-row" key={chat.id}>
                  <div className="sr-auto-chat-avatar">
                    {human ? <UserRound size={20} /> : <Bot size={20} />}
                  </div>
                  <div className="sr-auto-chat-info">
                    <strong>{channelName(chat.channel)} conversation</strong>
                    <span>Conversation ID · {chat.id.slice(0, 8)}</span>
                    <small><Clock3 size={13} /> {timeAgo(chat.last_message_at)}</small>
                  </div>
                  <span className={`sr-auto-chat-status ${human ? "status-human" : "status-ai"}`}>
                    {human ? "Human handling" : "AI handling"}
                  </span>
                  <button
                    type="button"
                    disabled={busyConversation === chat.id}
                    className={`sr-auto-chat-action ${human ? "action-resume" : "action-handover"}`}
                    onClick={() => void setConversationAI(chat, human)}
                  >
                    {busyConversation === chat.id ? (
                      <Loader2 className="sr-auto-spin" size={15} />
                    ) : human ? (
                      <Play size={15} />
                    ) : (
                      <Headphones size={15} />
                    )}
                    {human ? "Resume AI" : "Take over"}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="sr-auto-safety">
        <div className="sr-auto-safety-icon"><ShieldCheck size={22} /></div>
        <div>
          <h3>Human-safe replies</h3>
          <p>
            SleepReply should only answer from verified business information. It
            must not make up prices, stock availability, payment confirmations,
            delivery promises, or refund decisions. Sensitive or uncertain
            conversations should be handed to a human.
          </p>
        </div>
      </section>
    </main>
  );
}
