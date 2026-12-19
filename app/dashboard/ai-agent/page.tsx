"use client";

import { useCallback, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import "./ai-agent.css";

type AgentSettings = {
  business_name: string;
  description: string;
  voice: string;
  instructions: string;
  mode: "full_auto" | "suggestions_only" | "outside_hours";
};

const defaults: AgentSettings = {
  business_name: "",
  description: "",
  voice: "Friendly and professional",
  instructions: "",
  mode: "full_auto",
};

export default function AIAgentPage() {
  const [settings, setSettings] = useState<AgentSettings>(defaults);
  const [workspaceId, setWorkspaceId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const supabase = createSupabaseBrowserClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please sign in to configure your AI agent.");
      }

      const { data: workspace, error: workspaceError } = await supabase
        .from("workspaces")
        .select("id,name")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (workspaceError) throw workspaceError;

      if (!workspace) {
        throw new Error("No workspace was found for this account.");
      }

      setWorkspaceId(workspace.id);

      const { data, error: settingsError } = await supabase
        .from("ai_settings")
        .select("business_name,description,voice,instructions,mode")
        .eq("workspace_id", workspace.id)
        .maybeSingle();

      if (settingsError) throw settingsError;

      setSettings({
        business_name: data?.business_name || workspace.name || "",
        description: data?.description || "",
        voice: data?.voice || defaults.voice,
        instructions: data?.instructions || "",
        mode:
          data?.mode === "full_auto" ||
          data?.mode === "suggestions_only" ||
          data?.mode === "outside_hours"
            ? data.mode
            : defaults.mode,
      });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to load AI agent settings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const update = useCallback(
    <K extends keyof AgentSettings>(key: K, value: AgentSettings[K]) => {
      setSettings((current) => ({
        ...current,
        [key]: value,
      }));
    },
    []
  );

  async function saveSettings() {
    if (!workspaceId || loading || saving) return;

    if (!settings.business_name.trim()) {
      setError("Please enter a business or agent name.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const supabase = createSupabaseBrowserClient();

      const { error: saveError } = await supabase
        .from("ai_settings")
        .upsert(
          {
            workspace_id: workspaceId,
            business_name: settings.business_name.trim(),
            description: settings.description.trim(),
            voice: settings.voice,
            instructions: settings.instructions.trim(),
            mode: settings.mode,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "workspace_id",
          }
        );

      if (saveError) throw saveError;

      setNotice("AI agent settings saved successfully.");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to save AI agent settings."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="sr-ai-agent-page">
      <header className="sr-ai-agent-header">
        <div>
          <div className="sr-ai-agent-breadcrumb">
            Dashboard <span>/ AI Agent</span>
          </div>

          <h1>AI Agent</h1>

          <p>
            Configure how your AI assistant talks to customers, supports your
            team and helps convert conversations.
          </p>
        </div>

        <button
          type="button"
          className="sr-ai-agent-save"
          onClick={saveSettings}
          disabled={loading || saving || !workspaceId}
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
      </header>

      {error && (
        <div className="sr-ai-agent-alert error">
          {error}
        </div>
      )}

      {notice && (
        <div className="sr-ai-agent-alert success">
          {notice}
        </div>
      )}

      <section className="sr-ai-agent-status">
        <div className="sr-ai-agent-bot-icon">✦</div>

        <div className="sr-ai-agent-status-copy">
          <strong>Your AI sales agent</strong>

          <p>
            Set your assistant&apos;s identity and response behavior. Actual live
            replies still depend on your connected messaging channel and AI
            provider configuration.
          </p>
        </div>

        <span className="sr-ai-agent-pill">
          <i />
          Configuration
        </span>
      </section>

      <div className="sr-ai-agent-grid">
        <section className="sr-ai-agent-card">
          <div className="sr-ai-agent-card-heading">
            <div>
              <h2>Agent identity</h2>
              <p>Give your assistant business context to work from.</p>
            </div>

            <span className="sr-ai-agent-card-icon">♙</span>
          </div>

          {loading ? (
            <div className="sr-ai-agent-loading">
              Loading settings…
            </div>
          ) : (
            <>
              <label>Business / agent name</label>

              <input
                value={settings.business_name}
                onChange={(e) =>
                  update("business_name", e.target.value)
                }
                placeholder="e.g. SleepReply Support"
              />

              <label>Business description</label>

              <textarea
                rows={4}
                value={settings.description}
                onChange={(e) =>
                  update("description", e.target.value)
                }
                placeholder="Describe your business, customers, products and services…"
              />

              <label>Brand voice</label>

              <select
                value={settings.voice}
                onChange={(e) =>
                  update("voice", e.target.value)
                }
              >
                <option>Friendly and professional</option>
                <option>Warm and conversational</option>
                <option>Confident and sales-focused</option>
                <option>Formal and concise</option>
                <option>Custom voice (describe below)</option>
              </select>
            </>
          )}
        </section>

        <section className="sr-ai-agent-card">
          <div className="sr-ai-agent-card-heading">
            <div>
              <h2>Response mode</h2>
              <p>Choose how much autonomy the agent has.</p>
            </div>

            <span className="sr-ai-agent-card-icon">⚙</span>
          </div>

          <div className="sr-ai-agent-mode-list">
            {(
              [
                [
                  "full_auto",
                  "Automatic replies",
                  "AI can reply automatically when your connected channel and workflow allow it.",
                ],
                [
                  "suggestions_only",
                  "Reply suggestions",
                  "AI prepares suggestions for a human team member to review and send.",
                ],
                [
                  "outside_hours",
                  "Outside business hours",
                  "AI responds automatically only outside your configured business hours.",
                ],
              ] as const
            ).map(([value, title, description]) => (
              <button
                type="button"
                key={value}
                className={`sr-ai-agent-mode ${
                  settings.mode === value ? "selected" : ""
                }`}
                onClick={() => update("mode", value)}
              >
                <span className="sr-ai-agent-radio">
                  {settings.mode === value ? "●" : "○"}
                </span>

                <span>
                  <strong>{title}</strong>
                  <small>{description}</small>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="sr-ai-agent-card sr-ai-agent-wide">
          <div className="sr-ai-agent-card-heading">
            <div>
              <h2>Instructions &amp; guardrails</h2>
              <p>
                Tell the AI how to handle customer conversations and what it
                must avoid.
              </p>
            </div>

            <span className="sr-ai-agent-card-icon">✎</span>
          </div>

          <label>Custom instructions</label>

          <textarea
            rows={7}
            value={settings.instructions}
            onChange={(e) =>
              update("instructions", e.target.value)
            }
            placeholder={
              "Example:\n• Answer using our business knowledge and approved information.\n• Ask a helpful follow-up question when customer needs are unclear.\n• Never invent prices, discounts, delivery times or policies.\n• Escalate complaints, payment disputes and sensitive cases to a human.\n• Keep replies clear, polite and concise."
            }
          />

          <div className="sr-ai-agent-helper">
            Avoid adding passwords, secret keys or sensitive customer information
            to these instructions.
          </div>
        </section>

        <section className="sr-ai-agent-card sr-ai-agent-wide">
          <div className="sr-ai-agent-card-heading">
            <div>
              <h2>Agent capabilities</h2>
              <p>
                Overview of supported behaviors in the SleepReply AI workflow.
              </p>
            </div>

            <span className="sr-ai-agent-card-icon">✧</span>
          </div>

          <div className="sr-ai-agent-capabilities">
            <div>
              <b>✓</b>
              <span>
                <strong>Customer response assistance</strong>
                <small>
                  Draft or send replies based on the selected response mode.
                </small>
              </span>
            </div>

            <div>
              <b>✓</b>
              <span>
                <strong>Business knowledge context</strong>
                <small>
                  Use trained business information when the AI workflow
                  retrieves it.
                </small>
              </span>
            </div>

            <div>
              <b>✓</b>
              <span>
                <strong>Human handoff</strong>
                <small>
                  Keep a team member involved when a case needs attention.
                </small>
              </span>
            </div>

            <div>
              <b>✓</b>
              <span>
                <strong>Sales support</strong>
                <small>
                  Help answer product questions and guide customers toward
                  relevant offers.
                </small>
              </span>
            </div>
          </div>

          <p className="sr-ai-agent-footnote">
            This page saves configuration to your existing{" "}
            <code>ai_settings</code> table. It does not independently activate a
            model, channel integration or workflow that has not been connected
            elsewhere.
          </p>
        </section>
      </div>
    </main>
  );
}