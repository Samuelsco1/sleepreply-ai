"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import "./analytics.css";

type Conversation = {
  id: string;
  status?: string | null;
  channel?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  customer_id?: string | null;
};

type Message = {
  id: string;
  conversation_id?: string | null;
  sender_type?: string | null;
  direction?: string | null;
  created_at?: string | null;
};

type Customer = { id: string; created_at?: string | null; channel?: string | null };

function dateDaysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function formatNumber(value: number) {
  return new Intl.NumberFormat().format(value);
}

export default function AnalyticsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [range, setRange] = useState<"7" | "30" | "90">("30");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please sign in to view analytics.");
      }

      const { data: workspace, error: workspaceError } = await supabase
        .from("workspaces")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (workspaceError) throw workspaceError;
      if (!workspace) throw new Error("No workspace was found for this account.");

      const since = dateDaysAgo(Number(range));

      const [conversationResult, customerResult] = await Promise.all([
        supabase
          .from("conversations")
          .select("id,status,channel,created_at,updated_at,customer_id")
          .eq("workspace_id", workspace.id)
          .gte("created_at", since),
        supabase
          .from("customers")
          .select("id,created_at,channel")
          .eq("workspace_id", workspace.id)
          .gte("created_at", since),
      ]);

      if (conversationResult.error) throw conversationResult.error;
      if (customerResult.error) throw customerResult.error;

      const conversationRows = (conversationResult.data ?? []) as Conversation[];
      setConversations(conversationRows);
      setCustomers((customerResult.data ?? []) as Customer[]);

      // Restrict message analytics to conversations in this workspace and date range.
      const conversationIds = conversationRows.map((conversation) => conversation.id);

      if (conversationIds.length === 0) {
        setMessages([]);
      } else {
        const { data: messageRows, error: messageError } = await supabase
          .from("messages")
          .select("id,conversation_id,sender_type,direction,created_at")
          .in("conversation_id", conversationIds)
          .gte("created_at", since);

        if (messageError) throw messageError;
        setMessages((messageRows ?? []) as Message[]);
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to load analytics. Check the workspace data schema."
      );
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const totalConversations = conversations.length;
  const totalMessages = messages.length;
  const newCustomers = customers.length;

  const openConversations = conversations.filter(
    (conversation) =>
      !["closed", "resolved", "archived"].includes(
        (conversation.status || "").toLowerCase()
      )
  ).length;

  const aiMessages = messages.filter((message) =>
    ["ai", "assistant", "bot"].includes(
      (message.sender_type || message.direction || "").toLowerCase()
    )
  ).length;

  const customerMessages = messages.filter((message) =>
    ["customer", "user", "inbound"].includes(
      (message.sender_type || message.direction || "").toLowerCase()
    )
  ).length;

  const channelCounts = useMemo(() => {
    const counts: Record<string, number> = {};

    conversations.forEach((conversation) => {
      const channel = conversation.channel || "Unknown";
      counts[channel] = (counts[channel] || 0) + 1;
    });

    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [conversations]);

  const dailyCounts = useMemo(() => {
    const days = Number(range);
    const map = new Map<string, number>();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      map.set(
        date.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        }),
        0
      );
    }

    conversations.forEach((conversation) => {
      if (!conversation.created_at) return;

      const key = new Date(conversation.created_at).toLocaleDateString(
        undefined,
        { month: "short", day: "numeric" }
      );

      if (map.has(key)) {
        map.set(key, (map.get(key) || 0) + 1);
      }
    });

    return Array.from(map.entries());
  }, [conversations, range]);

  const maxDaily = Math.max(1, ...dailyCounts.map(([, count]) => count));
  const channelMax = Math.max(1, ...channelCounts.map(([, count]) => count));

  return (
    <main className="sr-analytics-page">
      <header className="sr-analytics-header">
        <div>
          <div className="sr-analytics-breadcrumb">
            Dashboard <span>/ Analytics &amp; Reports</span>
          </div>
          <h1>Analytics &amp; Reports</h1>
          <p>
            Understand conversation activity, customer growth and messaging
            performance across your workspace.
          </p>
        </div>
        <div className="sr-analytics-header-actions">
          <select
            value={range}
            onChange={(event) => setRange(event.target.value as typeof range)}
            aria-label="Analytics date range"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
          <button onClick={() => void loadAnalytics()} type="button">
            ↻ Refresh
          </button>
        </div>
      </header>

      {error && <div className="sr-analytics-alert">{error}</div>}

      <section className="sr-analytics-stats">
        <div>
          <span>Conversations</span>
          <strong>{loading ? "—" : formatNumber(totalConversations)}</strong>
          <small>Created in selected period</small>
          <b className="purple">▣</b>
        </div>
        <div>
          <span>Messages processed</span>
          <strong>{loading ? "—" : formatNumber(totalMessages)}</strong>
          <small>Inbound and outbound messages</small>
          <b className="blue">✉</b>
        </div>
        <div>
          <span>New customers</span>
          <strong>{loading ? "—" : formatNumber(newCustomers)}</strong>
          <small>Added in selected period</small>
          <b className="green">♙</b>
        </div>
        <div>
          <span>Open conversations</span>
          <strong>{loading ? "—" : formatNumber(openConversations)}</strong>
          <small>Not marked closed or resolved</small>
          <b className="orange">◷</b>
        </div>
      </section>

      <div className="sr-analytics-grid">
        <section className="sr-analytics-card sr-analytics-wide">
          <div className="sr-analytics-card-head">
            <div>
              <h2>Conversation volume</h2>
              <p>Daily conversations over the selected time range.</p>
            </div>
            <span>Trend</span>
          </div>

          <div className="sr-analytics-chart">
            {dailyCounts.map(([day, count], index) => (
              <div
                className="sr-analytics-bar-column"
                key={`${day}-${index}`}
                title={`${day}: ${count}`}
              >
                <div
                  className="sr-analytics-bar"
                  style={{
                    height: `${Math.max(3, (count / maxDaily) * 100)}%`,
                  }}
                />
                <small>
                  {Number(range) <= 7 ||
                  index % (Number(range) === 30 ? 5 : 15) === 0
                    ? day
                    : ""}
                </small>
              </div>
            ))}
          </div>

          <div className="sr-analytics-chart-legend">
            <span>
              <i /> Conversations
            </span>
            <strong>{formatNumber(totalConversations)} total</strong>
          </div>
        </section>

        <section className="sr-analytics-card">
          <div className="sr-analytics-card-head">
            <div>
              <h2>Channel breakdown</h2>
              <p>Conversations by channel.</p>
            </div>
          </div>

          {channelCounts.length ? (
            <div className="sr-analytics-channel-list">
              {channelCounts.map(([channel, count]) => (
                <div key={channel}>
                  <div>
                    <span>{channel}</span>
                    <strong>{count}</strong>
                  </div>
                  <div className="sr-analytics-progress">
                    <i style={{ width: `${(count / channelMax) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="sr-analytics-empty">
              No channel activity in this period.
            </div>
          )}
        </section>

        <section className="sr-analytics-card">
          <div className="sr-analytics-card-head">
            <div>
              <h2>AI &amp; customer messages</h2>
              <p>Message classification from stored sender fields.</p>
            </div>
          </div>

          <div className="sr-analytics-message-stats">
            <div>
              <span>AI / assistant</span>
              <strong>{loading ? "—" : aiMessages}</strong>
              <small>Identified by sender type</small>
            </div>
            <div>
              <span>Customer / inbound</span>
              <strong>{loading ? "—" : customerMessages}</strong>
              <small>Identified by sender type</small>
            </div>
          </div>

          <p className="sr-analytics-footnote">
            Counts depend on the sender_type or direction values used by your
            messaging integration.
          </p>
        </section>
      </div>

      <p className="sr-analytics-disclaimer">
        Reports are calculated from available Supabase records. Revenue, ad
        spend, conversion rates and response-time metrics are not shown unless
        those data points are tracked in your database.
      </p>
    </main>
  );
}
