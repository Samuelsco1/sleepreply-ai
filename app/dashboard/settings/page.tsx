"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import "./settings.css";
import { useBranding } from "@/lib/installation/use-branding";
import {
  Settings,
  User,
  Building2,
  Brain,
  Bell,
  ShieldCheck,
  Save,
  Loader2,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Lock,
  Mail,
  ChevronRight,
} from "lucide-react";

type Workspace = {
  id: string;
  name: string;
};

type AISettings = {
  business_name: string;
  business_description: string;
  brand_voice: string;
  system_instructions: string;
  ai_mode: "full_auto" | "suggestions_only" | "outside_hours";
};

type Notice = {
  type: "success" | "error";
  message: string;
};

const DEFAULT_AI_SETTINGS: AISettings = {
  business_name: "",
  business_description: "",
  brand_voice: "Friendly and professional",
  system_instructions: "",
  ai_mode: "full_auto",
};

const brandVoices = [
  "Friendly and professional",
  "Warm and conversational",
  "Formal and business-like",
  "Casual and relaxed",
  "Persuasive and sales-focused",
  "Concise and direct",
];

export default function SettingsPage() {
  const supabase = createSupabaseBrowserClient();
  const branding = useBranding();
  // Support both flat and nested branding context shapes without assuming
  // optional properties exist on BrandingContextValue.
  const brandingValues = branding as unknown as {
    companyName?: string;
    primaryColor?: string;
    secondaryColor?: string;
    branding?: {
      companyName?: string;
      primaryColor?: string;
      secondaryColor?: string;
    };
  };

  const brandName =
    brandingValues?.branding?.companyName ||
    brandingValues?.companyName ||
    "Your Business";

  const brandPrimary =
    brandingValues?.branding?.primaryColor ||
    brandingValues?.primaryColor ||
    "#7c3aed";

  const brandSecondary =
    brandingValues?.branding?.secondaryColor ||
    brandingValues?.secondaryColor ||
    "#4f46e5";

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingWorkspace, setSavingWorkspace] = useState(false);
  const [savingAI, setSavingAI] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [notice, setNotice] = useState<Notice | null>(null);

  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [workspaceName, setWorkspaceName] = useState("");

  const [aiSettings, setAISettings] =
    useState<AISettings>(DEFAULT_AI_SETTINGS);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [notifications, setNotifications] = useState({
    productUpdates: true,
    securityAlerts: true,
    usageAlerts: true,
    marketingEmails: false,
  });

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    if (!userId) return;
    try {
      const saved = window.localStorage.getItem(`sr-notifications-${userId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        setNotifications((current) => ({
          ...current,
          ...parsed,
        }));
      }
    } catch (error) {
      console.warn("Could not read saved notification preferences:", error);
    }
  }, [userId]);

  function showNotice(type: "success" | "error", message: string) {
    setNotice({ type, message });

    window.setTimeout(() => {
      setNotice(null);
    }, 5000);
  }

  async function loadSettings() {
    setLoading(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        showNotice("error", "Please sign in to access your settings.");
        return;
      }

      setUserId(user.id);
      setEmail(user.email || "");
      setFullName(user.user_metadata?.full_name || "");

      // Workspace and AI settings are loaded separately so a missing table,
      // permission issue, or optional AI configuration cannot blank the page.
      const { data: workspaceData, error: workspaceError } = await supabase
        .from("workspaces")
        .select("id, name")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (workspaceError) {
        console.error("Workspace settings load error:", workspaceError);
        showNotice(
          "error",
          "Your profile loaded, but workspace settings could not be retrieved. Check the workspaces table and its Supabase RLS policies."
        );
        return;
      }

      if (!workspaceData) {
        setWorkspace(null);
        setWorkspaceName("");
        return;
      }

      setWorkspace(workspaceData);
      setWorkspaceName(workspaceData.name || "");

      const { data: aiData, error: aiError } = await supabase
        .from("ai_settings")
        .select(
          "business_name, business_description, brand_voice, system_instructions, ai_mode"
        )
        .eq("workspace_id", workspaceData.id)
        .maybeSingle();

      if (aiError) {
        console.error("AI settings load error:", aiError);
        showNotice(
          "error",
          "Workspace loaded. AI preferences could not be retrieved; check the ai_settings table and its Supabase RLS policies."
        );
        return;
      }

      if (aiData) {
        setAISettings({
          business_name: aiData.business_name || "",
          business_description: aiData.business_description || "",
          brand_voice: aiData.brand_voice || "Friendly and professional",
          system_instructions: aiData.system_instructions || "",
          ai_mode: aiData.ai_mode || "full_auto",
        });
      }
    } catch (error) {
      console.error("Settings loading error:", error);
      showNotice("error", "Could not retrieve some settings. Check your connection and Supabase permissions.");
    } finally {
      setLoading(false);
    }
  }

  async function saveProfile() {
    if (!userId) return;

    setSavingProfile(true);

    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: fullName.trim(),
        },
      });

      if (error) throw error;

      showNotice("success", "Profile information updated successfully.");
    } catch (error) {
      console.error("Profile update error:", error);
      showNotice("error", "Unable to update profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function saveWorkspace() {
    if (!workspace) {
      showNotice("error", "Workspace not found.");
      return;
    }

    if (!workspaceName.trim()) {
      showNotice("error", "Workspace name cannot be empty.");
      return;
    }

    setSavingWorkspace(true);

    try {
      const { error } = await supabase
        .from("workspaces")
        .update({
          name: workspaceName.trim(),
        })
        .eq("id", workspace.id);

      if (error) throw error;

      setWorkspace({
        ...workspace,
        name: workspaceName.trim(),
      });

      showNotice("success", "Workspace settings saved.");
    } catch (error) {
      console.error("Workspace update error:", error);
      showNotice(
        "error",
        "Unable to save workspace settings. Check your permissions."
      );
    } finally {
      setSavingWorkspace(false);
    }
  }

  async function saveAISettings() {
    if (!workspace) {
      showNotice("error", "Workspace not found.");
      return;
    }

    setSavingAI(true);

    try {
      const payload = {
        workspace_id: workspace.id,
        business_name: aiSettings.business_name.trim(),
        business_description: aiSettings.business_description.trim(),
        brand_voice: aiSettings.brand_voice,
        system_instructions: aiSettings.system_instructions.trim(),
        ai_mode: aiSettings.ai_mode,
      };

      const { error } = await supabase
        .from("ai_settings")
        .upsert(payload, {
          onConflict: "workspace_id",
        });

      if (error) throw error;

      showNotice("success", "AI preferences saved successfully.");
    } catch (error) {
      console.error("AI settings update error:", error);
      showNotice(
        "error",
        "Unable to save AI preferences. Check your database permissions."
      );
    } finally {
      setSavingAI(false);
    }
  }

  async function updatePassword() {
    if (!newPassword || !confirmPassword) {
      showNotice("error", "Please enter and confirm your new password.");
      return;
    }

    if (newPassword.length < 8) {
      showNotice("error", "Password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      showNotice("error", "Passwords do not match.");
      return;
    }

    setChangingPassword(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      setNewPassword("");
      setConfirmPassword("");

      showNotice("success", "Your password has been updated.");
    } catch (error) {
      console.error("Password update error:", error);
      showNotice("error", "Unable to update password. Please try again.");
    } finally {
      setChangingPassword(false);
    }
  }

  function toggleNotification(key: keyof typeof notifications) {
    setNotifications((current) => {
      const updated = { ...current, [key]: !current[key] };
      if (userId) {
        try {
          window.localStorage.setItem(
            `sr-notifications-${userId}`,
            JSON.stringify(updated)
          );
        } catch (error) {
          console.warn("Could not save notification preferences:", error);
        }
      }
      return updated;
    });
  }

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--brand-primary)]" />
          <p className="text-sm text-gray-500">Loading your settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="sr-settings-page min-h-screen bg-[#f8f9fc] px-4 py-6 sm:px-6 lg:px-8" style={{ "--brand-primary": brandPrimary, "--brand-secondary": brandSecondary } as CSSProperties}>
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-[var(--brand-primary)]">
              <Settings className="h-4 w-4" />
              <span>Account management</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              Settings
            </h1>

            <p className="mt-2 text-sm text-gray-500 sm:text-base">
              Manage your account, workspace, AI preferences and security.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--brand-primary)_12%,white)] text-[var(--brand-primary)]">
              <User className="h-5 w-5" />
            </div>

            <div>
              <p className="text-sm font-semibold text-gray-900">
                {fullName || email || "Account"}
              </p>
              <p className="text-xs text-gray-500">Account settings</p>
            </div>
          </div>
        </div>

        {/* Notice */}
        {notice && (
          <div
            className={`mb-6 flex items-start gap-3 rounded-xl border p-4 ${
              notice.type === "success"
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {notice.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            )}

            <p className="text-sm font-medium">{notice.message}</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[230px_1fr]">
          {/* Navigation */}
          <aside className="h-fit rounded-2xl border border-gray-200 bg-white p-3 shadow-sm">
            <p className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Settings menu
            </p>

            {[
              { label: "Profile", icon: User, target: "profile" },
              { label: "Workspace", icon: Building2, target: "workspace" },
              { label: "AI Preferences", icon: Brain, target: "ai" },
              { label: "Notifications", icon: Bell, target: "notifications" },
              { label: "Security", icon: ShieldCheck, target: "security" },
            ].map((item) => (
              <a
                key={item.target}
                href={`#${item.target}`}
                className="mb-1 flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-gray-600 transition hover:bg-[color-mix(in_srgb,var(--brand-primary)_8%,white)] hover:text-[var(--brand-primary)]"
              >
                <span className="flex items-center gap-3">
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </span>

                <ChevronRight className="h-4 w-4 opacity-50" />
              </a>
            ))}
          </aside>

          {/* Main settings */}
          <div className="space-y-6">
            {/* Profile */}
            <section
              id="profile"
              className="scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7"
            >
              <div className="mb-6 flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--brand-primary)_12%,white)] text-[var(--brand-primary)]">
                  <User className="h-6 w-6" />
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Profile information
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Manage the personal details associated with your account.
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Full name
                  </label>

                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand-primary)_12%,white)]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Email address
                  </label>

                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                    <input
                      type="email"
                      value={email}
                      readOnly
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm text-gray-500 outline-none"
                    />
                  </div>

                  <p className="mt-2 text-xs text-gray-400">
                    Email changes require account verification.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={saveProfile}
                  disabled={savingProfile}
                  className="flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-secondary)] disabled:opacity-60"
                >
                  {savingProfile ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}

                  Save profile
                </button>
              </div>
            </section>

            {/* Workspace */}
            <section
              id="workspace"
              className="scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7"
            >
              <div className="mb-6 flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--brand-primary)_12%,white)] text-[var(--brand-primary)]">
                  <Building2 className="h-6 w-6" />
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Workspace
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Configure your workspace and business identity.
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Workspace name
                </label>

                <input
                  type="text"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="My business workspace"
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand-primary)_12%,white)]"
                />

                <p className="mt-2 text-xs text-gray-400">
                  This name identifies your workspace in your business account.
                </p>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={saveWorkspace}
                  disabled={savingWorkspace || !workspace}
                  className="flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-secondary)] disabled:opacity-60"
                >
                  {savingWorkspace ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}

                  Save workspace
                </button>
              </div>
            </section>

            {/* AI preferences */}
            <section
              id="ai"
              className="scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7"
            >
              <div className="mb-6 flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-fuchsia-100 text-fuchsia-600">
                  <Brain className="h-6 w-6" />
                </div>

                <div>
                  <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
                    AI preferences
                    <Sparkles className="h-4 w-4 text-[var(--brand-primary)]" />
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Define how your AI assistant communicates with customers.
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Business name
                  </label>

                  <input
                    type="text"
                    value={aiSettings.business_name}
                    onChange={(e) =>
                      setAISettings({
                        ...aiSettings,
                        business_name: e.target.value,
                      })
                    }
                    placeholder="Enter your business name"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand-primary)_12%,white)]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Business description
                  </label>

                  <textarea
                    rows={4}
                    value={aiSettings.business_description}
                    onChange={(e) =>
                      setAISettings({
                        ...aiSettings,
                        business_description: e.target.value,
                      })
                    }
                    placeholder="Describe your business, products, services and customers..."
                    className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand-primary)_12%,white)]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    AI brand voice
                  </label>

                  <select
                    value={aiSettings.brand_voice}
                    onChange={(e) =>
                      setAISettings({
                        ...aiSettings,
                        brand_voice: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand-primary)_12%,white)]"
                  >
                    {brandVoices.map((voice) => (
                      <option key={voice} value={voice}>
                        {voice}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Custom AI instructions
                  </label>

                  <textarea
                    rows={5}
                    value={aiSettings.system_instructions}
                    onChange={(e) =>
                      setAISettings({
                        ...aiSettings,
                        system_instructions: e.target.value,
                      })
                    }
                    placeholder="Tell your AI how to respond, what to avoid, when to escalate, and how to represent your business..."
                    className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand-primary)_12%,white)]"
                  />

                  <p className="mt-2 text-xs text-gray-400">
                    Your assistant should never invent prices, product availability,
                    delivery terms or other business facts.
                  </p>
                </div>

                <div>
                  <label className="mb-3 block text-sm font-medium text-gray-700">
                    AI operating mode
                  </label>

                  <div className="space-y-3">
                    {[
                      {
                        value: "full_auto",
                        title: "Full Auto-Reply",
                        description:
                          "AI can automatically respond to incoming customer messages.",
                      },
                      {
                        value: "suggestions_only",
                        title: "Suggestions Only",
                        description:
                          "AI generates suggested replies for a human to review.",
                      },
                      {
                        value: "outside_hours",
                        title: "Outside Business Hours",
                        description:
                          "AI handles messages outside your configured business hours.",
                      },
                    ].map((mode) => (
                      <label
                        key={mode.value}
                        className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${
                          aiSettings.ai_mode === mode.value
                            ? "border-[var(--brand-primary)] bg-[color-mix(in_srgb,var(--brand-primary)_8%,white)]"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="ai_mode"
                          value={mode.value}
                          checked={aiSettings.ai_mode === mode.value}
                          onChange={() =>
                            setAISettings({
                              ...aiSettings,
                              ai_mode: mode.value as AISettings["ai_mode"],
                            })
                          }
                          className="mt-1 accent-[var(--brand-primary)]"
                        />

                        <div>
                          <p className="text-sm font-semibold text-gray-900">
                            {mode.title}
                          </p>

                          <p className="mt-1 text-sm text-gray-500">
                            {mode.description}
                          </p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={saveAISettings}
                  disabled={savingAI || !workspace}
                  className="flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-secondary)] disabled:opacity-60"
                >
                  {savingAI ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}

                  Save AI preferences
                </button>
              </div>
            </section>

            {/* Notifications */}
            <section
              id="notifications"
              className="scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7"
            >
              <div className="mb-6 flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                  <Bell className="h-6 w-6" />
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Notifications
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Choose which notifications you would like to receive.
                  </p>
                </div>
              </div>

              <div className="divide-y divide-gray-100">
                {[
                  {
                    key: "productUpdates" as const,
                    title: "Product updates",
                    description:
                      "Receive information about new features and improvements.",
                  },
                  {
                    key: "securityAlerts" as const,
                    title: "Security alerts",
                    description:
                      "Get notified about important account security events.",
                  },
                  {
                    key: "usageAlerts" as const,
                    title: "Usage alerts",
                    description:
                      "Receive reminders when you approach your usage limits.",
                  },
                  {
                    key: "marketingEmails" as const,
                    title: "Marketing emails",
                    description:
                      "Receive occasional product announcements and offers.",
                  },
                ].map((item) => (
                  <div
                    key={item.key}
                    role="group"
                    aria-label={item.title}
                    onClick={() => toggleNotification(item.key)}
                    className="sr-notification-row flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-5 transition hover:bg-gray-50 focus-within:bg-gray-50"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900">
                        {item.title}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        {item.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={notifications[item.key]}
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleNotification(item.key);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === " " || event.key === "Enter") {
                          event.stopPropagation();
                        }
                      }}
                      className={`sr-notification-switch relative h-7 w-12 shrink-0 rounded-full transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-purple-200 ${
                        notifications[item.key]
                          ? "bg-[var(--brand-primary)]"
                          : "bg-gray-300"
                      }`}
                    >
                      <span
                        className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-md transition-all ${
                          notifications[item.key]
                            ? "left-[26px]"
                            : "left-1"
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs leading-5 text-gray-400">
                Your choices are saved in this browser for your account. Actual email
                and in-app delivery still depends on notification services being configured.
              </p>
            </section>

            {/* Security */}
            <section
              id="security"
              className="scroll-mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7"
            >
              <div className="mb-6 flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                  <ShieldCheck className="h-6 w-6" />
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Security & password
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Keep your account protected by using a strong password.
                  </p>
                </div>
              </div>

              <div className="mb-5 rounded-xl border border-gray-100 bg-gray-50 p-4">
                <div className="flex items-center gap-3">
                  <Lock className="h-5 w-5 text-gray-500" />

                  <div>
                    <p className="text-sm font-semibold text-gray-800">
                      Account password
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Change your password securely through Supabase Auth.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    New password
                  </label>

                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 pr-12 text-sm outline-none transition focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand-primary)_12%,white)]"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Confirm new password
                  </label>

                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your new password"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--brand-primary)_12%,white)]"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={updatePassword}
                  disabled={changingPassword}
                  className="flex items-center gap-2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
                >
                  {changingPassword ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}

                  Update password
                </button>
              </div>
            </section>

            {/* Footer */}
            <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white px-5 py-4 sm:flex-row">
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Sparkles className="h-4 w-4 text-[var(--brand-primary)]" />
                {brandName} Account Center
              </div>

              <p className="text-xs text-gray-400">
                Your account settings are managed securely.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}