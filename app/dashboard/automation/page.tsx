"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Activity,
  MessageSquareText,
  Clock3,
  Users,
  Workflow,
  WandSparkles,
  Bot,
  Check,
  ChevronDown,
  Loader2,
  Pause,
  Play,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
  X,
} from "lucide-react";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import "./automation.css";

type AutomationRule = {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  trigger_type: string;
  trigger_value: string | null;
  action_type: string;
  action_value: string | null;
  is_active: boolean;
  created_at: string;
};

type AISettings = {
  business_name: string;
  business_description: string;
  brand_voice: string;
  system_instructions: string;
  ai_mode: "full_auto" | "suggestions_only" | "outside_hours";
};

const defaultAISettings: AISettings = {
  business_name: "",
  business_description: "",
  brand_voice: "Friendly and professional",
  system_instructions:
    "Answer customers clearly and accurately. Never invent business information. Escalate complex or sensitive requests to a human agent.",
  ai_mode: "full_auto",
};

const triggerOptions = [
  { value: "keyword", label: "Message contains keyword" },
  { value: "first_message", label: "First message from customer" },
  { value: "outside_hours", label: "Message outside business hours" },
  { value: "unanswered", label: "Customer message unanswered" },
];

const actionOptions = [
  { value: "ai_reply", label: "Let AI generate a reply" },
  { value: "send_message", label: "Send a predefined message" },
  { value: "handover", label: "Assign to human agent" },
];

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function Switch({
  checked,
  onChange,
  disabled = false,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 rounded-full transition-colors",
        checked ? "bg-violet-600" : "bg-slate-300",
        disabled && "cursor-not-allowed opacity-50"
      )}
    >
      <span
        className={cn(
          "absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-6" : "translate-x-1"
        )}
      />
    </button>
  );
}

function Badge({
  children,
  color = "purple",
}: {
  children: ReactNode;
  color?: "purple" | "green" | "gray" | "orange";
}) {
  const colors = {
    purple: "bg-violet-50 text-violet-700 border-violet-100",
    green: "bg-emerald-50 text-emerald-700 border-emerald-100",
    gray: "bg-slate-100 text-slate-600 border-slate-200",
    orange: "bg-orange-50 text-orange-700 border-orange-100",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
        colors[color]
      )}
    >
      {children}
    </span>
  );
}

function Modal({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {children}
      </div>
    </div>
  );
}

export default function AutomationPage() {
  const [supabase] = useState(() => createSupabaseBrowserClient());

  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [aiSettings, setAISettings] =
    useState<AISettings>(defaultAISettings);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState<AutomationRule | null>(null);

  const [ruleForm, setRuleForm] = useState({
    name: "",
    description: "",
    trigger_type: "keyword",
    trigger_value: "",
    action_type: "ai_reply",
    action_value: "",
    is_active: true,
  });

  const [showSettings, setShowSettings] = useState(false);

  const notify = (message: string, isError = false) => {
    setSuccess(isError ? "" : message);
    setError(isError ? message : "");

    window.setTimeout(() => {
      setSuccess("");
      setError("");
    }, 4500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const { data: workspace, error: workspaceError } = await supabase
        .from("workspaces")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (workspaceError) throw workspaceError;

      if (!workspace) {
        throw new Error("No workspace was found for your account.");
      }

      setWorkspaceId(workspace.id);

      const { data: ruleData, error: rulesError } = await supabase
        .from("automation_rules")
        .select("*")
        .eq("workspace_id", workspace.id)
        .order("created_at", { ascending: false });

      if (rulesError) throw rulesError;

      setRules((ruleData || []) as AutomationRule[]);

      const { data: settingsData, error: settingsError } = await supabase
        .from("ai_settings")
        .select(
          "business_name,business_description,brand_voice,system_instructions,ai_mode"
        )
        .eq("workspace_id", workspace.id)
        .maybeSingle();

      if (settingsError) throw settingsError;

      if (settingsData) {
        setAISettings({
          business_name: settingsData.business_name || "",
          business_description: settingsData.business_description || "",
          brand_voice:
            settingsData.brand_voice || defaultAISettings.brand_voice,
          system_instructions:
            settingsData.system_instructions ||
            defaultAISettings.system_instructions,
          ai_mode: settingsData.ai_mode || "full_auto",
        });
      }
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Unable to load automation settings.",
        true
      );
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingRule(null);

    setRuleForm({
      name: "",
      description: "",
      trigger_type: "keyword",
      trigger_value: "",
      action_type: "ai_reply",
      action_value: "",
      is_active: true,
    });

    setShowModal(true);
  };

  const applyTemplate = (template: {
    name: string;
    description: string;
    trigger_type: string;
    trigger_value: string;
    action_type: string;
    action_value: string;
  }) => {
    setEditingRule(null);
    setRuleForm({ ...template, is_active: false });
    setShowModal(true);
  };

  const openEditModal = (rule: AutomationRule) => {
    setEditingRule(rule);

    setRuleForm({
      name: rule.name,
      description: rule.description || "",
      trigger_type: rule.trigger_type,
      trigger_value: rule.trigger_value || "",
      action_type: rule.action_type,
      action_value: rule.action_value || "",
      is_active: rule.is_active,
    });

    setShowModal(true);
  };

  const saveRule = async () => {
    if (!workspaceId) {
      notify("Workspace not found.", true);
      return;
    }

    if (!ruleForm.name.trim()) {
      notify("Please enter an automation name.", true);
      return;
    }

    if (
      ruleForm.trigger_type === "keyword" &&
      !ruleForm.trigger_value.trim()
    ) {
      notify("Enter the keyword that should trigger this rule.", true);
      return;
    }

    if (
      ruleForm.action_type === "send_message" &&
      !ruleForm.action_value.trim()
    ) {
      notify("Enter the message this automation should send.", true);
      return;
    }

    setSaving(true);

    const payload = {
      workspace_id: workspaceId,
      name: ruleForm.name.trim(),
      description: ruleForm.description.trim() || null,
      trigger_type: ruleForm.trigger_type,
      trigger_value: ruleForm.trigger_value.trim() || null,
      action_type: ruleForm.action_type,
      action_value: ruleForm.action_value.trim() || null,
      is_active: ruleForm.is_active,
    };

    try {
      if (editingRule) {
        const { error: updateError } = await supabase
          .from("automation_rules")
          .update(payload)
          .eq("id", editingRule.id)
          .eq("workspace_id", workspaceId);

        if (updateError) throw updateError;

        notify("Automation updated successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("automation_rules")
          .insert(payload);

        if (insertError) throw insertError;

        notify("Automation created successfully.");
      }

      setShowModal(false);
      await loadData();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Unable to save automation.",
        true
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleRule = async (rule: AutomationRule) => {
    if (!workspaceId) return;

    const { error: updateError } = await supabase
      .from("automation_rules")
      .update({ is_active: !rule.is_active })
      .eq("id", rule.id)
      .eq("workspace_id", workspaceId);

    if (updateError) {
      notify(updateError.message, true);
      return;
    }

    setRules((current) =>
      current.map((item) =>
        item.id === rule.id
          ? { ...item, is_active: !item.is_active }
          : item
      )
    );

    notify(rule.is_active ? "Automation paused." : "Automation activated.");
  };

  const deleteRule = async (rule: AutomationRule) => {
    if (!workspaceId) return;

    const confirmed = window.confirm(
      `Delete "${rule.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    const { error: deleteError } = await supabase
      .from("automation_rules")
      .delete()
      .eq("id", rule.id)
      .eq("workspace_id", workspaceId);

    if (deleteError) {
      notify(deleteError.message, true);
      return;
    }

    setRules((current) => current.filter((item) => item.id !== rule.id));

    notify("Automation deleted.");
  };

  const saveAISettings = async () => {
    if (!workspaceId) return;

    setSettingsSaving(true);

    try {
      const { error: saveError } = await supabase.from("ai_settings").upsert(
        {
          workspace_id: workspaceId,
          ...aiSettings,
        },
        {
          onConflict: "workspace_id",
        }
      );

      if (saveError) throw saveError;

      notify("AI settings saved successfully.");
      setShowSettings(false);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Unable to save AI settings.",
        true
      );
    } finally {
      setSettingsSaving(false);
    }
  };

  const filteredRules = rules.filter((rule) =>
    `${rule.name} ${rule.description || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const activeRules = rules.filter((rule) => rule.is_active).length;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
          <p className="text-sm text-slate-500">
            Loading your automation workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="sr-automation-page mx-auto w-full max-w-[1600px] pb-12">
      {(success || error) && (
        <div
          className={cn(
            "flex items-center gap-3 rounded-xl border px-4 py-3 text-sm",
            error
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          )}
        >
          {error ? (
            <AlertCircle className="h-5 w-5 shrink-0" />
          ) : (
            <Check className="h-5 w-5 shrink-0" />
          )}
          <span>{error || success}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-violet-600">
            <Sparkles className="h-4 w-4" />
            AI WORKSPACE
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
            AI Automation
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 md:text-base">
            Automate customer conversations, create intelligent workflows,
            and control how your AI assistant responds.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setShowSettings(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Settings2 className="h-4 w-4" />
            AI Settings
          </button>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700"
          >
            <Plus className="h-4 w-4" />
            Create Automation
          </button>
        </div>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <Zap className="h-5 w-5" />
            </div>
            <Badge color="purple">Workspace</Badge>
          </div>

          <div className="mt-5 text-3xl font-bold text-slate-900">
            {rules.length}
          </div>

          <p className="mt-1 text-sm text-slate-500">Total automations</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Play className="h-5 w-5" />
            </div>
            <Badge color="green">Enabled</Badge>
          </div>

          <div className="mt-5 text-3xl font-bold text-slate-900">
            {activeRules}
          </div>

          <p className="mt-1 text-sm text-slate-500">Active automations</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Bot className="h-5 w-5" />
            </div>
            <Badge color="purple">AI</Badge>
          </div>

          <div className="mt-5 text-lg font-bold text-slate-900">
            {aiSettings.ai_mode === "full_auto"
              ? "Full Auto"
              : aiSettings.ai_mode === "suggestions_only"
                ? "Suggestions"
                : "Outside Hours"}
          </div>

          <p className="mt-1 text-sm text-slate-500">Assistant reply mode</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <Badge color="orange">Safety</Badge>
          </div>

          <div className="mt-5 text-lg font-bold text-slate-900">
            Human Handover
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Configure safe AI instructions
          </p>
        </div>
      </div>

      {/* AI assistant panel */}
      <div className="overflow-hidden rounded-2xl border border-violet-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 bg-gradient-to-r from-violet-50 via-white to-indigo-50 p-6 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-lg shadow-violet-200">
              <Bot className="h-7 w-7" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  AI Customer Assistant
                </h2>
                <Badge color="purple">
                  <Sparkles className="mr-1 h-3 w-3" />
                  Smart Assistant
                </Badge>
              </div>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Control your assistant&apos;s response mode, business knowledge,
                communication style, and instructions for handling customers.
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowSettings(true)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-violet-700 shadow-sm ring-1 ring-violet-200 transition hover:bg-violet-50"
          >
            Configure Assistant
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-4 border-t border-slate-100 p-6 md:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Business
            </p>
            <p className="mt-2 font-semibold text-slate-800">
              {aiSettings.business_name || "Not configured"}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Brand voice
            </p>
            <p className="mt-2 font-semibold text-slate-800">
              {aiSettings.brand_voice || "Not configured"}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Response mode
            </p>
            <p className="mt-2 font-semibold text-slate-800">
              {aiSettings.ai_mode === "full_auto"
                ? "Automatic replies"
                : aiSettings.ai_mode === "suggestions_only"
                  ? "Human approval required"
                  : "Outside business hours"}
            </p>
          </div>
        </div>
      </div>

      {/* Automation starter templates and workflow capabilities */}
      <section className="sr-automation-starters">
        <div className="sr-automation-section-heading">
          <div>
            <span className="sr-automation-eyebrow">GET STARTED FASTER</span>
            <h2>Automation templates</h2>
            <p>Launch a useful workflow in seconds, then customize it for your business.</p>
          </div>
          <Badge color="purple"><WandSparkles className="mr-1 h-3 w-3" /> Quick setup</Badge>
        </div>
        <div className="sr-automation-template-grid">
          <button type="button" className="sr-automation-template" onClick={() => applyTemplate({
            name: "Welcome new customers", description: "Greet first-time customers and introduce how we can help.",
            trigger_type: "first_message", trigger_value: "", action_type: "ai_reply", action_value: ""
          })}>
            <span className="sr-automation-template-icon violet"><MessageSquareText /></span>
            <span className="sr-automation-template-copy"><strong>Welcome customers</strong><small>Friendly first-message greeting</small></span>
            <span className="sr-automation-template-arrow">＋</span>
          </button>
          <button type="button" className="sr-automation-template" onClick={() => applyTemplate({
            name: "Capture interested leads", description: "Respond to pricing or product enquiries and help qualify interested prospects.",
            trigger_type: "keyword", trigger_value: "price, pricing, interested", action_type: "ai_reply", action_value: ""
          })}>
            <span className="sr-automation-template-icon blue"><Users /></span>
            <span className="sr-automation-template-copy"><strong>Qualify new leads</strong><small>Handle product and pricing enquiries</small></span>
            <span className="sr-automation-template-arrow">＋</span>
          </button>
          <button type="button" className="sr-automation-template" onClick={() => applyTemplate({
            name: "Escalate complex requests", description: "Route sensitive, complicated, or unresolved customer requests to a human agent.",
            trigger_type: "unanswered", trigger_value: "", action_type: "handover", action_value: ""
          })}>
            <span className="sr-automation-template-icon amber"><ShieldCheck /></span>
            <span className="sr-automation-template-copy"><strong>Human handover</strong><small>Escalate unresolved conversations</small></span>
            <span className="sr-automation-template-arrow">＋</span>
          </button>
          <button type="button" className="sr-automation-template" onClick={() => applyTemplate({
            name: "After-hours assistant", description: "Let the assistant handle customer messages received outside business hours.",
            trigger_type: "outside_hours", trigger_value: "", action_type: "ai_reply", action_value: ""
          })}>
            <span className="sr-automation-template-icon green"><Clock3 /></span>
            <span className="sr-automation-template-copy"><strong>After-hours replies</strong><small>Keep conversations moving 24/7</small></span>
            <span className="sr-automation-template-arrow">＋</span>
          </button>
        </div>
      </section>

      <section className="sr-automation-capabilities">
        <div className="sr-automation-capability">
          <Activity />
          <div><strong>Workflow control</strong><span>Pause, activate, edit, and manage each rule.</span></div>
        </div>
        <div className="sr-automation-capability">
          <Bot />
          <div><strong>AI-powered responses</strong><span>Use your assistant settings and brand voice.</span></div>
        </div>
        <div className="sr-automation-capability">
          <ShieldCheck />
          <div><strong>Human-safe escalation</strong><span>Keep sensitive conversations in human hands.</span></div>
        </div>
      </section>

      {/* Rules section */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:p-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Automation Rules
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Build workflows that respond to specific customer events.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search automations..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-50 sm:w-56"
              />
            </div>

            <button
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-sm font-semibold text-violet-700 transition hover:bg-violet-100"
            >
              <Plus className="h-4 w-4" />
              New Rule
            </button>
          </div>
        </div>

        {filteredRules.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
              <Zap className="h-7 w-7" />
            </div>

            <h3 className="mt-5 text-lg font-semibold text-slate-900">
              {rules.length === 0
                ? "No automation rules yet"
                : "No matching automations"}
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
              {rules.length === 0
                ? "Create your first workflow to define how your AI assistant should respond to customer messages and events."
                : "Try a different search term to find your automation."}
            </p>

            {rules.length === 0 && (
              <button
                onClick={openCreateModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
              >
                <Plus className="h-4 w-4" />
                Create your first automation
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRules.map((rule) => (
              <div
                key={rule.id}
                className="flex flex-col gap-4 p-5 transition hover:bg-slate-50/70 md:flex-row md:items-center md:justify-between md:p-6"
              >
                <div className="flex min-w-0 items-start gap-4">
                  <div
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                      rule.is_active
                        ? "bg-violet-50 text-violet-600"
                        : "bg-slate-100 text-slate-400"
                    )}
                  >
                    <Zap className="h-5 w-5" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">
                        {rule.name}
                      </h3>

                      <Badge color={rule.is_active ? "green" : "gray"}>
                        {rule.is_active ? "Active" : "Paused"}
                      </Badge>
                    </div>

                    <p className="mt-1 text-sm text-slate-500">
                      {rule.description || "No description provided."}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1.5">
                        {triggerOptions.find(
                          (item) => item.value === rule.trigger_type
                        )?.label || rule.trigger_type}
                      </span>

                      <span className="text-slate-300">→</span>

                      <span className="rounded-lg bg-violet-50 px-2.5 py-1.5 text-violet-700">
                        {actionOptions.find(
                          (item) => item.value === rule.action_type
                        )?.label || rule.action_type}
                      </span>

                      {rule.trigger_value && (
                        <span className="rounded-lg border border-slate-200 px-2.5 py-1.5">
                          {rule.trigger_value}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 md:justify-end">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(rule)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => toggleRule(rule)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50"
                      title={rule.is_active ? "Pause automation" : "Activate automation"}
                    >
                      {rule.is_active ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </button>

                    <button
                      onClick={() => deleteRule(rule)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      title="Delete automation"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <Switch
                    checked={rule.is_active}
                    onChange={() => toggleRule(rule)}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-xs text-slate-500 md:px-6">
          <span>
            Showing {filteredRules.length} of {rules.length} automations
          </span>

          <button
            onClick={loadData}
            className="font-medium text-violet-600 hover:text-violet-700"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Safety panel */}
      <div className="flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-5 md:flex-row md:items-start md:p-6">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <ShieldCheck className="h-5 w-5" />
        </div>

        <div className="flex-1">
          <h3 className="font-semibold text-slate-900">
            AI safety and human handover
          </h3>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Your assistant should only answer using verified business
            information. It should not invent prices, availability, delivery
            promises, payment status, or refund policies. Configure clear
            instructions and send sensitive or uncertain conversations to a
            human agent.
          </p>

          <button
            onClick={() => setShowSettings(true)}
            className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-amber-800 hover:text-amber-900"
          >
            Configure AI instructions
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Create/Edit modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)}>
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingRule ? "Edit Automation" : "Create Automation"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Define the trigger and action for your workflow.
            </p>
          </div>

          <button
            onClick={() => setShowModal(false)}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Automation name
            </label>

            <input
              value={ruleForm.name}
              onChange={(event) =>
                setRuleForm({ ...ruleForm, name: event.target.value })
              }
              placeholder="e.g. Welcome new customers"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Description
            </label>

            <textarea
              value={ruleForm.description}
              onChange={(event) =>
                setRuleForm({ ...ruleForm, description: event.target.value })
              }
              rows={2}
              placeholder="Describe what this automation should do..."
              className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              When should it run?
            </label>

            <div className="relative">
              <select
                value={ruleForm.trigger_type}
                onChange={(event) =>
                  setRuleForm({
                    ...ruleForm,
                    trigger_type: event.target.value,
                  })
                }
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
              >
                {triggerOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          {ruleForm.trigger_type === "keyword" && (
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Trigger keyword
              </label>

              <input
                value={ruleForm.trigger_value}
                onChange={(event) =>
                  setRuleForm({
                    ...ruleForm,
                    trigger_value: event.target.value,
                  })
                }
                placeholder="e.g. pricing, order, hello"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
              />
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Then perform this action
            </label>

            <div className="relative">
              <select
                value={ruleForm.action_type}
                onChange={(event) =>
                  setRuleForm({
                    ...ruleForm,
                    action_type: event.target.value,
                  })
                }
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
              >
                {actionOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          {ruleForm.action_type === "send_message" && (
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Message to send
              </label>

              <textarea
                value={ruleForm.action_value}
                onChange={(event) =>
                  setRuleForm({
                    ...ruleForm,
                    action_value: event.target.value,
                  })
                }
                rows={3}
                placeholder="Enter the predefined customer message..."
                className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
              />
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Activate automation
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Enable this rule after saving.
              </p>
            </div>

            <Switch
              checked={ruleForm.is_active}
              onChange={(checked) =>
                setRuleForm({ ...ruleForm, is_active: checked })
              }
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 p-5">
          <button
            onClick={() => setShowModal(false)}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            onClick={saveRule}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {editingRule ? "Save Changes" : "Create Automation"}
          </button>
        </div>
      </Modal>

      {/* AI Settings modal */}
      <Modal open={showSettings} onClose={() => setShowSettings(false)}>
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              AI Assistant Settings
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Configure your assistant&apos;s behavior and brand voice.
            </p>
          </div>

          <button
            onClick={() => setShowSettings(false)}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Business name
            </label>

            <input
              value={aiSettings.business_name}
              onChange={(event) =>
                setAISettings({
                  ...aiSettings,
                  business_name: event.target.value,
                })
              }
              placeholder="Your company name"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Business description
            </label>

            <textarea
              value={aiSettings.business_description}
              onChange={(event) =>
                setAISettings({
                  ...aiSettings,
                  business_description: event.target.value,
                })
              }
              rows={3}
              placeholder="What does your business do? Who are your customers?"
              className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              AI response mode
            </label>

            <div className="relative">
              <select
                value={aiSettings.ai_mode}
                onChange={(event) =>
                  setAISettings({
                    ...aiSettings,
                    ai_mode: event.target.value as AISettings["ai_mode"],
                  })
                }
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
              >
                <option value="full_auto">
                  Full Auto — AI replies automatically
                </option>

                <option value="suggestions_only">
                  Suggestions Only — human approves replies
                </option>

                <option value="outside_hours">
                  Outside Hours — AI responds outside business hours
                </option>
              </select>

              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>

            <p className="mt-2 text-xs leading-5 text-slate-500">
              This saves your preferred response mode. Your message-processing
              service must enforce the mode before sending replies.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Brand voice
            </label>

            <input
              value={aiSettings.brand_voice}
              onChange={(event) =>
                setAISettings({
                  ...aiSettings,
                  brand_voice: event.target.value,
                })
              }
              placeholder="Friendly, professional, concise..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              AI instructions
            </label>

            <textarea
              value={aiSettings.system_instructions}
              onChange={(event) =>
                setAISettings({
                  ...aiSettings,
                  system_instructions: event.target.value,
                })
              }
              rows={5}
              placeholder="Instructions for how your assistant should respond..."
              className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
            />
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />

              <p className="text-xs leading-5 text-amber-800">
                Never allow the AI to invent prices, availability, order
                confirmations, payment status, or refund promises. For sensitive
                requests, instruct it to escalate to a human agent.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 p-5">
          <button
            onClick={() => setShowSettings(false)}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            onClick={saveAISettings}
            disabled={settingsSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
          >
            {settingsSaving && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            Save Settings
          </button>
        </div>
      </Modal>
    </div>
  );
}