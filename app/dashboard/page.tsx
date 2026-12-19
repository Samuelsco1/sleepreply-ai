"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  MessageSquare,
  Users,
  Bot,
  Zap,
  ArrowUpRight,
  ArrowRight,
  Inbox,
  Brain,
  Plug,
  Settings,
  Sparkles,
  Loader2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock3,
  Activity,
  ShieldCheck,
  Headphones,
  Camera,
  Send,
  Mail,
  Globe,
  TrendingUp,
  CircleHelp,
  AlertCircle,
  Contact,
} from "lucide-react";

type Workspace = {
  id: string;
  name: string;
};

type Conversation = {
  id: string;
  channel: string;
  status: string;
  ai_enabled: boolean;
  human_takeover: boolean;
  last_message_at: string | null;
  created_at: string;
  customer_id: string | null;
};

type Customer = {
  id: string;
  full_name: string | null;
  email: string | null;
  channel: string | null;
};

type Message = {
  id: string;
  conversation_id: string;
  sender_type: string;
  message_text: string;
  delivery_status: string;
  ai_generated: boolean;
  created_at: string;
};

type Channel = {
  id: string;
  channel: string;
  account_name: string | null;
  is_connected: boolean;
  is_enabled: boolean;
};

type AISettings = {
  business_name: string | null;
  ai_mode: string | null;
};

type DashboardStats = {
  conversations: number;
  openConversations: number;
  customers: number;
  totalMessages: number;
  aiReplies: number;
  humanReplies: number;
  activeChannels: number;
};

const slides = [
  {
    eyebrow: "YOUR BUSINESS NEVER SLEEPS",
    title: "Turn every message into an opportunity.",
    description:
      "Let AI handle customer conversations, answer questions and help your business close more deals, even when you're offline.",
    badge: "24/7 AI CUSTOMER ASSISTANT",
    primary: "Open your inbox",
    primaryLink: "/dashboard/inbox",
    secondary: "Configure your AI",
    secondaryLink: "/dashboard/automation",
    icon: MessageSquare,
    gradient: "from-[#10233f] via-[#174b78] to-[#087f8c]",
    visual: "conversation",
  },
  {
    eyebrow: "SMART AUTOMATION",
    title: "Your best assistant works around the clock.",
    description:
      "Automate repetitive customer questions, maintain your brand voice and keep conversations moving with intelligent AI responses.",
    badge: "INTELLIGENT AUTO-REPLIES",
    primary: "Explore automation",
    primaryLink: "/dashboard/automation",
    secondary: "Train your AI",
    secondaryLink: "/dashboard/knowledge",
    icon: Bot,
    gradient: "from-[#172554] via-[#1d4ed8] to-[#0e7490]",
    visual: "automation",
  },
  {
    eyebrow: "ONE INBOX. EVERY CHANNEL.",
    title: "Bring every customer conversation together.",
    description:
      "Manage conversations across supported messaging channels from one central workspace and deliver a consistent customer experience.",
    badge: "MULTI-CHANNEL MESSAGING",
    primary: "View integrations",
    primaryLink: "/dashboard/integrations",
    secondary: "View conversations",
    secondaryLink: "/dashboard/inbox",
    icon: Plug,
    gradient: "from-[#0f172a] via-[#1e40af] to-[#0f766e]",
    visual: "channels",
  },
];

const channelIcons: Record<string, typeof MessageSquare> = {
  whatsapp: MessageSquare,
  instagram: Camera,
  facebook: Contact,
  messenger: Contact,
  telegram: Send,
  email: Mail,
  website: Globe,
  x: MessageSquare,
};

const channelColors: Record<string, string> = {
  whatsapp: "bg-green-100 text-green-700",
  instagram: "bg-pink-100 text-pink-700",
  facebook: "bg-blue-100 text-blue-700",
  messenger: "bg-blue-100 text-blue-700",
  telegram: "bg-sky-100 text-sky-700",
  email: "bg-orange-100 text-orange-700",
  website: "bg-violet-100 text-violet-700",
  x: "bg-gray-100 text-gray-700",
};

function formatChannel(channel: string) {
  if (!channel) return "Messaging";
  return channel.charAt(0).toUpperCase() + channel.slice(1);
}

function formatTime(date: string | null) {
  if (!date) return "No activity yet";

  const time = new Date(date);
  if (Number.isNaN(time.getTime())) return "Unknown activity";

  const difference = Date.now() - time.getTime();

  if (difference < 0) return time.toLocaleDateString();

  const minutes = Math.floor(difference / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return time.toLocaleDateString();
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
  href,
}: {
  title: string;
  value: number | string;
  description: string;
  icon: typeof MessageSquare;
  color: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-lg sm:p-6"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <h3 className="mt-3 text-3xl font-bold tracking-tight text-gray-900">
            {value}
          </h3>
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between">
        <p className="text-xs text-gray-500">{description}</p>
        <ArrowUpRight className="h-4 w-4 text-gray-400 transition group-hover:text-violet-600" />
      </div>
    </Link>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  href,
  action,
}: {
  icon: typeof MessageSquare;
  title: string;
  description: string;
  href: string;
  action: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-gray-900">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">{description}</p>
      <Link
        href={href}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
      >
        {action}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

export default function DashboardOverview() {
  // Memoize the client so the callback dependency remains stable across renders.
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [aiSettings, setAISettings] = useState<AISettings | null>(null);
  const [stats, setStats] = useState<DashboardStats>({
    conversations: 0,
    openConversations: 0,
    customers: 0,
    totalMessages: 0,
    aiReplies: 0,
    humanReplies: 0,
    activeChannels: 0,
  });

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError("");

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          throw new Error("Your session has expired. Please sign in again.");
        }

        const { data: workspaceData, error: workspaceError } = await supabase
          .from("workspaces")
          .select("id, name")
          .eq("owner_id", user.id)
          .maybeSingle();

        if (workspaceError) throw workspaceError;

        if (!workspaceData) {
          setWorkspace(null);
          setStats({
            conversations: 0,
            openConversations: 0,
            customers: 0,
            totalMessages: 0,
            aiReplies: 0,
            humanReplies: 0,
            activeChannels: 0,
          });
          setConversations([]);
          setCustomers([]);
          setChannels([]);
          setAISettings(null);
          return;
        }

        const workspaceId = workspaceData.id;
        setWorkspace(workspaceData);

        const [
          conversationResult,
          customerResult,
          messageResult,
          channelResult,
          aiResult,
        ] = await Promise.all([
          supabase
            .from("conversations")
            .select(
              "id, channel, status, ai_enabled, human_takeover, last_message_at, created_at, customer_id"
            )
            .eq("workspace_id", workspaceId)
            .order("last_message_at", { ascending: false, nullsFirst: false })
            .limit(10),
          supabase
            .from("customers")
            .select("id, full_name, email, channel")
            .eq("workspace_id", workspaceId)
            .order("created_at", { ascending: false })
            .limit(1000),
          supabase
            .from("messages")
            .select(
              "id, conversation_id, sender_type, message_text, delivery_status, ai_generated, created_at"
            )
            .eq("workspace_id", workspaceId)
            .order("created_at", { ascending: false })
            .limit(1000),
          supabase
            .from("connected_channels_safe")
            .select("id, channel, account_name, is_connected, is_enabled")
            .eq("workspace_id", workspaceId),
          supabase
            .from("ai_settings")
            .select("business_name, ai_mode")
            .eq("workspace_id", workspaceId)
            .maybeSingle(),
        ]);

        if (conversationResult.error) throw conversationResult.error;
        if (customerResult.error) throw customerResult.error;
        if (messageResult.error) throw messageResult.error;
        if (channelResult.error) throw channelResult.error;
        if (aiResult.error) throw aiResult.error;

        const conversationData = conversationResult.data || [];
        const customerData = customerResult.data || [];
        const messageData = messageResult.data || [];
        const channelData = channelResult.data || [];

        setConversations(conversationData);
        setCustomers(customerData);
        setChannels(channelData);
        setAISettings(aiResult.data);

        setStats({
          conversations: conversationData.length,
          openConversations: conversationData.filter((item) => item.status === "open").length,
          customers: customerData.length,
          totalMessages: messageData.length,
          aiReplies: messageData.filter(
            (message) => message.sender_type === "ai" || message.ai_generated
          ).length,
          humanReplies: messageData.filter((message) => message.sender_type === "agent").length,
          activeChannels: channelData.filter(
            (channel) => channel.is_connected && channel.is_enabled
          ).length,
        });
      } catch (err) {
        console.error("Overview dashboard error:", err);
        setError(
          err instanceof Error ? err.message : "Unable to load your dashboard."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [supabase]
  );

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => {
      setSlideIndex((current) => (current + 1) % slides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [autoPlay]);

  function nextSlide() {
    setSlideIndex((current) => (current + 1) % slides.length);
  }

  function previousSlide() {
    setSlideIndex((current) => (current - 1 + slides.length) % slides.length);
  }

  function getCustomerName(customerId: string | null) {
    if (!customerId) return "Unknown customer";
    const customer = customers.find((item) => item.id === customerId);
    return customer?.full_name || customer?.email || "Customer";
  }

  function getChannelIcon(channel: string) {
    return channelIcons[channel?.toLowerCase()] || MessageSquare;
  }

  const currentSlide = slides[slideIndex];
  const SlideIcon = currentSlide.icon;

  if (loading) {
    return (
      <div className="sr-overview-page sr-overview-loading flex min-h-[70vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
          <p className="text-sm text-gray-500">Preparing your SleepReply dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="sr-overview-page min-h-screen bg-[#f8f9fc] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-medium text-violet-600">
              <Sparkles className="h-4 w-4" />
              SleepReply AI Workspace
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              {workspace?.name ? `Welcome to ${workspace.name}` : "Welcome to SleepReply AI"}
            </h1>
            <p className="mt-2 text-sm text-gray-500 sm:text-base">
              Your conversations, automation and customer activity in one place.
            </p>
          </div>
          <button
            onClick={() => void loadDashboard(true)}
            disabled={refreshing}
            className="flex w-fit items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh dashboard
          </button>
        </div>

        {error && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 shrink-0" />
              {error}
            </div>
            <button onClick={() => void loadDashboard()} className="shrink-0 font-semibold underline">
              Retry
            </button>
          </div>
        )}

        <section
          className={`relative mb-8 min-h-[340px] overflow-hidden rounded-3xl bg-gradient-to-br ${currentSlide.gradient} text-white shadow-xl transition-colors duration-1000 sm:min-h-[390px] lg:min-h-[420px]`}
          onMouseEnter={() => setAutoPlay(false)}
          onMouseLeave={() => setAutoPlay(true)}
        >
          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-28 left-1/3 h-80 w-80 rounded-full bg-fuchsia-300/10 blur-3xl" />

          <div className="relative grid min-h-[340px] items-center gap-8 p-6 sm:min-h-[390px] sm:p-10 lg:grid-cols-2 lg:p-14">
            <div className="max-w-xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold tracking-wider backdrop-blur">
                <Sparkles className="h-4 w-4" />
                {currentSlide.badge}
              </div>
              <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-violet-100">
                {currentSlide.eyebrow}
              </p>
              <h2
                key={slideIndex}
                className="animate-[fadeInUp_0.6s_ease-out] text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl"
              >
                {currentSlide.title}
              </h2>
              <p className="mt-5 max-w-lg text-sm leading-7 text-violet-100 sm:text-base">
                {currentSlide.description}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href={currentSlide.primaryLink}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-violet-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-violet-50"
                >
                  {currentSlide.primary}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={currentSlide.secondaryLink}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                >
                  {currentSlide.secondary}
                </Link>
              </div>
            </div>

            <div className="relative flex min-h-[250px] items-center justify-center py-8 sm:min-h-[290px] lg:h-[320px]">
              <div className="absolute h-64 w-64 animate-pulse rounded-full border border-white/10 bg-white/5" />
              <div className="absolute h-48 w-48 rounded-full border border-white/20 bg-white/5" />
              <div
                key={`visual-${slideIndex}`}
                className="relative w-full max-w-sm animate-[fadeInUp_0.7s_ease-out]"
              >
                <div className="rounded-2xl border border-white/20 bg-white/10 p-5 shadow-2xl backdrop-blur-xl">
                  <div className="mb-5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20">
                        <SlideIcon className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">SleepReply AI</p>
                        <p className="text-xs text-violet-100">Intelligent assistant</p>
                      </div>
                    </div>
                    <span className="flex items-center gap-1.5 rounded-full bg-green-400/20 px-2 py-1 text-xs text-green-100">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-green-300" />
                      AI
                    </span>
                  </div>
                  <div className="space-y-3">
                    <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-white/15 p-3 text-xs leading-5">
                      Hello! I would like to know more about your services.
                    </div>
                    <div className="ml-auto max-w-[90%] rounded-2xl rounded-br-sm bg-white p-3 text-xs leading-5 text-violet-800">
                      Hello! Thanks for reaching out. I would be happy to help. What would you like to know?
                    </div>
                    <div className="max-w-[65%] rounded-2xl rounded-bl-sm bg-white/15 p-3 text-xs">
                      Are you available today?
                    </div>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-4">
                    <span className="text-xs text-violet-100">AI is handling the conversation</span>
                    <CheckCircle2 className="h-4 w-4 text-green-300" />
                  </div>
                </div>
                <div className="absolute -right-5 -top-5 flex items-center gap-2 rounded-xl border border-white/20 bg-white px-3 py-2 text-xs font-semibold text-violet-700 shadow-lg">
                  <Zap className="h-4 w-4 text-amber-500" />
                  Smart replies
                </div>
                <div className="absolute -bottom-5 -left-5 flex items-center gap-2 rounded-xl border border-white/20 bg-white px-3 py-2 text-xs font-semibold text-violet-700 shadow-lg">
                  <Clock3 className="h-4 w-4 text-green-500" />
                  24/7 assistant
                </div>
              </div>
            </div>
          </div>

          <div className="absolute bottom-5 left-6 right-6 flex items-center justify-between sm:left-10 sm:right-10 lg:bottom-7 lg:left-14 lg:right-14">
            <div className="flex items-center gap-2">
              {slides.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setSlideIndex(index)}
                  aria-label={`Go to slide ${index + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    index === slideIndex ? "w-8 bg-white" : "w-2 bg-white/40 hover:bg-white/70"
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={previousSlide}
                aria-label="Previous slide"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 transition hover:bg-white/20"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={nextSlide}
                aria-label="Next slide"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 transition hover:bg-white/20"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { title: "Open Inbox", description: "Manage conversations", icon: Inbox, href: "/dashboard/inbox", color: "bg-violet-100 text-violet-600" },
            { title: "Train Your AI", description: "Improve AI knowledge", icon: Brain, href: "/dashboard/knowledge", color: "bg-blue-100 text-blue-600" },
            { title: "Automation", description: "Configure auto-replies", icon: Zap, href: "/dashboard/automation", color: "bg-amber-100 text-amber-600" },
            { title: "Integrations", description: "Manage your channels", icon: Plug, href: "/dashboard/integrations", color: "bg-emerald-100 text-emerald-600" },
          ].map((action) => (
            <Link
              key={action.title}
              href={action.href}
              className="group flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-violet-200 hover:shadow-md sm:p-5"
            >
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${action.color}`}>
                <action.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-900">{action.title}</p>
                <p className="mt-1 hidden text-xs text-gray-500 sm:block">{action.description}</p>
              </div>
              <ArrowUpRight className="ml-auto hidden h-4 w-4 shrink-0 text-gray-400 group-hover:text-violet-600 sm:block" />
            </Link>
          ))}
        </div>

        <div className="mb-8">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900 sm:text-xl">Workspace Overview</h2>
              <p className="mt-1 text-sm text-gray-500">Your messaging and customer activity.</p>
            </div>
            <span className="flex items-center gap-2 rounded-full bg-green-50 px-3 py-2 text-xs font-medium text-green-700">
              <Activity className="h-3.5 w-3.5" />
              Live database data
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Conversations" value={stats.conversations} description="Recent workspace conversations" icon={MessageSquare} color="bg-violet-100 text-violet-600" href="/dashboard/inbox" />
            <StatCard title="Customers" value={stats.customers} description="Recent workspace contacts" icon={Users} color="bg-blue-100 text-blue-600" href="/dashboard/contacts" />
            <StatCard title="AI Replies" value={stats.aiReplies} description="AI messages in loaded records" icon={Bot} color="bg-fuchsia-100 text-fuchsia-600" href="/dashboard/automation" />
            <StatCard title="Open Conversations" value={stats.openConversations} description="Recent conversations marked open" icon={Inbox} color="bg-amber-100 text-amber-600" href="/dashboard/inbox" />
          </div>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-[1.5fr_1fr]">
          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-5 sm:px-6">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Recent Conversations</h2>
                <p className="mt-1 text-sm text-gray-500">Latest customer activity.</p>
              </div>
              <Link href="/dashboard/inbox" className="flex items-center gap-1 text-sm font-semibold text-violet-600 hover:text-violet-700">
                View inbox
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            {conversations.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No conversations yet"
                description="Connect a messaging channel to start receiving customer conversations in your workspace."
                href="/dashboard/integrations"
                action="Connect a channel"
              />
            ) : (
              <div className="divide-y divide-gray-100">
                {conversations.slice(0, 7).map((conversation) => {
                  const ChannelIcon = getChannelIcon(conversation.channel);
                  return (
                    <Link
                      key={conversation.id}
                      href={`/dashboard/inbox?conversation=${conversation.id}`}
                      className="flex items-center gap-3 px-5 py-4 transition hover:bg-gray-50 sm:px-6"
                    >
                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        channelColors[conversation.channel?.toLowerCase()] || "bg-violet-100 text-violet-600"
                      }`}>
                        <ChannelIcon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-900">{getCustomerName(conversation.customer_id)}</p>
                        <p className="mt-1 truncate text-xs text-gray-500">
                          {formatChannel(conversation.channel)} · {formatTime(conversation.last_message_at)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          conversation.status === "open"
                            ? "bg-green-50 text-green-700"
                            : conversation.status === "needs_human"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-gray-100 text-gray-600"
                        }`}>
                          {conversation.status === "needs_human" ? "Needs human" : conversation.status}
                        </span>
                        {conversation.human_takeover ? (
                          <span className="text-[10px] text-amber-600">Human takeover</span>
                        ) : conversation.ai_enabled ? (
                          <span className="text-[10px] text-violet-600">AI enabled</span>
                        ) : null}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">AI Assistant</h2>
                <p className="mt-1 text-sm text-gray-500">Your workspace AI configuration.</p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                <Bot className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-6 rounded-2xl bg-gradient-to-br from-violet-50 to-fuchsia-50 p-5">
              <div className="flex items-center gap-3">
                <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-violet-600 text-white">
                  <Bot className="h-6 w-6" />
                  <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-violet-50 bg-green-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">{aiSettings?.business_name || "Your AI Assistant"}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    {aiSettings?.ai_mode === "full_auto"
                      ? "Full auto-reply mode"
                      : aiSettings?.ai_mode === "suggestions_only"
                        ? "Suggestions only mode"
                        : aiSettings?.ai_mode === "outside_hours"
                          ? "Outside business hours mode"
                          : "AI settings not configured"}
                  </p>
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between rounded-xl border border-white bg-white/80 p-3">
                <span className="text-xs font-medium text-gray-600">AI settings</span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  aiSettings ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"
                }`}>
                  {aiSettings ? "Configured" : "Not configured"}
                </span>
              </div>
              <Link href="/dashboard/automation" className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700">
                Configure AI Assistant
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <span className="text-sm text-gray-600">Total messages loaded</span>
                </div>
                <span className="text-sm font-bold text-gray-900">{stats.totalMessages}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-600">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <span className="text-sm text-gray-600">Active connected channels</span>
                </div>
                <span className="text-sm font-bold text-gray-900">{stats.activeChannels}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <Headphones className="h-4 w-4" />
                  </div>
                  <span className="text-sm text-gray-600">Human agent replies</span>
                </div>
                <span className="text-sm font-bold text-gray-900">{stats.humanReplies}</span>
              </div>
            </div>
          </section>
        </div>

        <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Messaging Channels</h2>
              <p className="mt-1 text-sm text-gray-500">Channels configured in your workspace.</p>
            </div>
            <Link href="/dashboard/integrations" className="flex w-fit items-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:border-violet-200 hover:text-violet-700">
              Manage integrations
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {channels.length === 0 ? (
            <EmptyState
              icon={Plug}
              title="No messaging channels configured"
              description="Connect your supported messaging platforms to bring customer conversations into SleepReply AI."
              href="/dashboard/integrations"
              action="Explore integrations"
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {channels.map((channel) => {
                const ChannelIcon = getChannelIcon(channel.channel);
                const connected = channel.is_connected && channel.is_enabled;
                return (
                  <div key={channel.id} className="flex items-center gap-3 rounded-xl border border-gray-100 p-4 transition hover:border-violet-200 hover:bg-violet-50/30">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      channelColors[channel.channel?.toLowerCase()] || "bg-violet-100 text-violet-600"
                    }`}>
                      <ChannelIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-gray-900">{formatChannel(channel.channel)}</p>
                      <p className="mt-1 truncate text-xs text-gray-500">{channel.account_name || "Messaging account"}</p>
                    </div>
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${connected ? "bg-green-500" : "bg-gray-300"}`}
                      title={connected ? "Connected" : "Not active"}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="mb-6 rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50 via-white to-fuchsia-50 p-5 sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white shadow-lg shadow-violet-200">
                <TrendingUp className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">Ready to improve your customer experience?</h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">
                  Teach your assistant about your business, connect messaging channels and configure your automated responses.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/dashboard/knowledge" className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700">
                Train your AI
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/dashboard/settings" className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50">
                <Settings className="h-4 w-4" />
                Settings
              </Link>
            </div>
          </div>
        </section>

        <div className="flex flex-col items-center justify-between gap-3 py-4 sm:flex-row">
          <p className="text-xs text-gray-400">SleepReply AI · Intelligent customer messaging</p>
          <Link href="/dashboard/help" className="flex items-center gap-2 text-xs text-gray-500 transition hover:text-violet-600">
            <CircleHelp className="h-4 w-4" />
            Help & Support
          </Link>
        </div>
      </div>


<style jsx global>{`
  .sr-overview-page { min-height:100%; padding:28px 30px; background:#f7f8fc; color:#17182b; font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; }
  .sr-overview-page * { box-sizing:border-box; }
  .sr-overview-page a { color:inherit; text-decoration:none; }
  .sr-overview-page button { font:inherit; cursor:pointer; }
  .sr-overview-page .mx-auto { margin-left:auto; margin-right:auto; }
  .sr-overview-page .max-w-7xl { max-width:1320px; }
  .sr-overview-page .min-h-screen { min-height:100%; }
  .sr-overview-page .min-h-\[70vh\] { min-height:70vh; }
  .sr-overview-page .bg-\[\#f8f9fc\] { background:#f7f8fc; }
  .sr-overview-page .flex { display:flex; }
  .sr-overview-page .grid { display:grid; }
  .sr-overview-page .hidden { display:none; }
  .sr-overview-page .block { display:block; }
  .sr-overview-page .inline-flex { display:inline-flex; }
  .sr-overview-page .flex-col { flex-direction:column; }
  .sr-overview-page .flex-wrap { flex-wrap:wrap; }
  .sr-overview-page .items-center { align-items:center; }
  .sr-overview-page .items-start { align-items:flex-start; }
  .sr-overview-page .justify-center { justify-content:center; }
  .sr-overview-page .justify-between { justify-content:space-between; }
  .sr-overview-page .gap-1 { gap:4px; } .sr-overview-page .gap-2 { gap:8px; }
  .sr-overview-page .gap-3 { gap:12px; } .sr-overview-page .gap-4 { gap:16px; }
  .sr-overview-page .gap-5 { gap:20px; } .sr-overview-page .gap-6 { gap:24px; }
  .sr-overview-page .gap-8 { gap:32px; }
  .sr-overview-page .grid-cols-1 { grid-template-columns:minmax(0,1fr); }
  .sr-overview-page .grid-cols-2 { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .sr-overview-page .grid-cols-4 { grid-template-columns:repeat(4,minmax(0,1fr)); }
  .sr-overview-page .relative { position:relative; } .sr-overview-page .absolute { position:absolute; }
  .sr-overview-page .inset-0 { inset:0; } .sr-overview-page .overflow-hidden { overflow:hidden; }
  .sr-overview-page .overflow-x-auto { overflow-x:auto; } .sr-overview-page .min-w-0 { min-width:0; }
  .sr-overview-page .w-full { width:100%; } .sr-overview-page .w-fit { width:fit-content; }
  .sr-overview-page .max-w-xl { max-width:36rem; } .sr-overview-page .max-w-lg { max-width:32rem; }
  .sr-overview-page .max-w-sm { max-width:24rem; }
  .sr-overview-page .shrink-0 { flex-shrink:0; } .sr-overview-page .ml-auto { margin-left:auto; }
  .sr-overview-page .mb-3 { margin-bottom:12px; } .sr-overview-page .mb-5 { margin-bottom:20px; }
  .sr-overview-page .mb-6 { margin-bottom:24px; } .sr-overview-page .mb-7 { margin-bottom:28px; }
  .sr-overview-page .mb-8 { margin-bottom:32px; } .sr-overview-page .mt-1 { margin-top:4px; }
  .sr-overview-page .mt-2 { margin-top:8px; } .sr-overview-page .mt-3 { margin-top:12px; }
  .sr-overview-page .mt-4 { margin-top:16px; } .sr-overview-page .mt-5 { margin-top:20px; }
  .sr-overview-page .mt-6 { margin-top:24px; } .sr-overview-page .mt-7 { margin-top:28px; }
  .sr-overview-page .p-3 { padding:12px; } .sr-overview-page .p-4 { padding:16px; }
  .sr-overview-page .p-5 { padding:20px; } .sr-overview-page .p-6 { padding:24px; }
  .sr-overview-page .px-2 { padding-left:8px;padding-right:8px; } .sr-overview-page .px-3 { padding-left:12px;padding-right:12px; }
  .sr-overview-page .px-4 { padding-left:16px;padding-right:16px; } .sr-overview-page .px-5 { padding-left:20px;padding-right:20px; }
  .sr-overview-page .px-6 { padding-left:24px;padding-right:24px; } .sr-overview-page .py-1 { padding-top:4px;padding-bottom:4px; }
  .sr-overview-page .py-2 { padding-top:8px;padding-bottom:8px; } .sr-overview-page .py-3 { padding-top:12px;padding-bottom:12px; }
  .sr-overview-page .py-4 { padding-top:16px;padding-bottom:16px; } .sr-overview-page .py-5 { padding-top:20px;padding-bottom:20px; }
  .sr-overview-page .py-6 { padding-top:24px;padding-bottom:24px; } .sr-overview-page .py-12 { padding-top:48px;padding-bottom:48px; }
  .sr-overview-page .rounded-full { border-radius:9999px; } .sr-overview-page .rounded-xl { border-radius:12px; }
  .sr-overview-page .rounded-2xl { border-radius:16px; } .sr-overview-page .rounded-3xl { border-radius:24px; }
  .sr-overview-page .border { border:1px solid #e5e7eb; } .sr-overview-page .border-b { border-bottom:1px solid #f3f4f6; }
  .sr-overview-page .border-gray-100 { border-color:#f3f4f6; } .sr-overview-page .border-gray-200 { border-color:#e5e7eb; }
  .sr-overview-page .border-violet-100 { border-color:#ede9fe; } .sr-overview-page .border-red-200 { border-color:#fecaca; }
  .sr-overview-page .bg-white { background:#fff; } .sr-overview-page .bg-gray-50 { background:#f9fafb; }
  .sr-overview-page .bg-red-50 { background:#fef2f2; } .sr-overview-page .bg-green-50 { background:#f0fdf4; }
  .sr-overview-page .bg-violet-50 { background:#f5f3ff; } .sr-overview-page .bg-violet-100 { background:#ede9fe; }
  .sr-overview-page .bg-blue-50 { background:#eff6ff; } .sr-overview-page .bg-blue-100 { background:#dbeafe; }
  .sr-overview-page .bg-fuchsia-50 { background:#fdf4ff; } .sr-overview-page .bg-amber-50 { background:#fffbeb; }
  .sr-overview-page .bg-emerald-50 { background:#ecfdf5; } .sr-overview-page .bg-green-100 { background:#dcfce7; }
  .sr-overview-page .bg-pink-100 { background:#fce7f3; } .sr-overview-page .bg-sky-100 { background:#e0f2fe; }
  .sr-overview-page .bg-orange-100 { background:#ffedd5; } .sr-overview-page .bg-gray-100 { background:#f3f4f6; }
  .sr-overview-page .bg-violet-600 { background:#6d28d9; } .sr-overview-page .bg-violet-700 { background:#5b21b6; }
  .sr-overview-page .text-white { color:#fff; } .sr-overview-page .text-gray-900 { color:#111827; }
  .sr-overview-page .text-gray-700 { color:#374151; } .sr-overview-page .text-gray-600 { color:#4b5563; }
  .sr-overview-page .text-gray-500 { color:#6b7280; } .sr-overview-page .text-gray-400 { color:#9ca3af; }
  .sr-overview-page .text-violet-600 { color:#7c3aed; } .sr-overview-page .text-violet-700 { color:#6d28d9; }
  .sr-overview-page .text-blue-600 { color:#2563eb; } .sr-overview-page .text-fuchsia-600 { color:#c026d3; }
  .sr-overview-page .text-amber-600 { color:#d97706; } .sr-overview-page .text-green-700 { color:#15803d; }
  .sr-overview-page .text-red-700 { color:#b91c1c; } .sr-overview-page .text-emerald-600 { color:#059669; }
  .sr-overview-page .text-xs { font-size:12px; } .sr-overview-page .text-sm { font-size:14px; }
  .sr-overview-page .text-base { font-size:16px; } .sr-overview-page .text-lg { font-size:18px; }
  .sr-overview-page .text-2xl { font-size:24px; } .sr-overview-page .text-3xl { font-size:30px; }
  .sr-overview-page .font-medium { font-weight:500; } .sr-overview-page .font-semibold { font-weight:600; }
  .sr-overview-page .font-bold { font-weight:700; } .sr-overview-page .tracking-tight { letter-spacing:-.025em; }
  .sr-overview-page .leading-tight { line-height:1.25; } .sr-overview-page .leading-6 { line-height:1.5rem; }
  .sr-overview-page .leading-7 { line-height:1.75rem; } .sr-overview-page .text-center { text-align:center; }
  .sr-overview-page .truncate { overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
  .sr-overview-page .shadow-sm { box-shadow:0 1px 2px rgba(0,0,0,.05); } .sr-overview-page .shadow-lg { box-shadow:0 10px 15px rgba(0,0,0,.1); }
  .sr-overview-page .shadow-xl { box-shadow:0 20px 25px rgba(0,0,0,.12); } .sr-overview-page .transition { transition:all .2s ease; }
  .sr-overview-page .transition-colors { transition:background-color .3s,color .3s; } .sr-overview-page .hover\\:bg-gray-50:hover { background:#f9fafb; }
  .sr-overview-page .hover\\:bg-violet-700:hover { background:#5b21b6; } .sr-overview-page .hover\\:shadow-md:hover { box-shadow:0 4px 12px rgba(0,0,0,.08); }
  .sr-overview-page .hover\\:border-violet-200:hover { border-color:#ddd6fe; } .sr-overview-page .hover\\:text-violet-700:hover { color:#6d28d9; }
  .sr-overview-page .disabled\\:opacity-60:disabled { opacity:.6; } .sr-overview-page .animate-spin { animation:srSpin 1s linear infinite; }
  .sr-overview-page .animate-pulse { animation:srPulse 2s ease-in-out infinite; }
  .sr-overview-page .sr-overview-loading { color:#6b7280; }
  .sr-overview-page .bg-gradient-to-br { background-image:linear-gradient(135deg,var(--sr-grad-a,#5b21b6),var(--sr-grad-b,#6d28d9),var(--sr-grad-c,#9333ea)); }
  .sr-overview-page .from-\\[\\#5b21b6\\] { --sr-grad-a:#5b21b6; } .sr-overview-page .via-\\[\\#6d28d9\\] { --sr-grad-b:#6d28d9; } .sr-overview-page .to-\\[\\#9333ea\\] { --sr-grad-c:#9333ea; }
  .sr-overview-page .from-\\[\\#312e81\\] { --sr-grad-a:#312e81; } .sr-overview-page .via-\\[\\#5b21b6\\] { --sr-grad-b:#5b21b6; } .sr-overview-page .to-\\[\\#7c3aed\\] { --sr-grad-c:#7c3aed; }
  .sr-overview-page .from-\\[\\#10233f\\] { --sr-grad-a:#10233f; } .sr-overview-page .via-\\[\\#174b78\\] { --sr-grad-b:#174b78; } .sr-overview-page .to-\\[\\#087f8c\\] { --sr-grad-c:#087f8c; }
  .sr-overview-page .from-\\[\\#172554\\] { --sr-grad-a:#172554; } .sr-overview-page .via-\\[\\#1d4ed8\\] { --sr-grad-b:#1d4ed8; } .sr-overview-page .to-\\[\\#0e7490\\] { --sr-grad-c:#0e7490; }
  .sr-overview-page .from-\\[\\#0f172a\\] { --sr-grad-a:#0f172a; } .sr-overview-page .via-\\[\\#1e40af\\] { --sr-grad-b:#1e40af; } .sr-overview-page .to-\\[\\#0f766e\\] { --sr-grad-c:#0f766e; }
  .sr-overview-page .sr-overview-page section { min-width:0; }
  .sr-overview-page .sr-overview-page h1,.sr-overview-page h2,.sr-overview-page h3,.sr-overview-page p { margin-top:0; }
  @keyframes srSpin { to { transform:rotate(360deg); } } @keyframes srPulse { 50% { opacity:.55; } }
  @media(min-width:640px) {
    .sr-overview-page .sm\\:flex-row { flex-direction:row; } .sr-overview-page .sm\\:items-center { align-items:center; }
    .sr-overview-page .sm\\:justify-between { justify-content:space-between; } .sr-overview-page .sm\\:grid-cols-2 { grid-template-columns:repeat(2,minmax(0,1fr)); }
    .sr-overview-page .sm\\:grid-cols-4 { grid-template-columns:repeat(4,minmax(0,1fr)); } .sr-overview-page .sm\\:p-5 { padding:20px; }
    .sr-overview-page .sm\\:p-6 { padding:24px; } .sr-overview-page .sm\\:p-7 { padding:28px; }
    .sr-overview-page .sm\\:px-6 { padding-left:24px;padding-right:24px; } .sr-overview-page .sm\\:px-10 { padding-left:40px;padding-right:40px; }
    .sr-overview-page .sm\\:text-base { font-size:16px; } .sr-overview-page .sm\\:text-xl { font-size:20px; }
    .sr-overview-page .sm\\:text-3xl { font-size:30px; } .sr-overview-page .sm\\:text-4xl { font-size:36px; }
    .sr-overview-page .sm\\:block { display:block; }
  }
  @media(min-width:1024px) {
    .sr-overview-page { padding:30px 34px; }
    .sr-overview-page .lg\\:grid-cols-2 { grid-template-columns:repeat(2,minmax(0,1fr)); }
    .sr-overview-page .lg\\:flex { display:flex; } .sr-overview-page .lg\\:p-14 { padding:56px; }
    .sr-overview-page .lg\\:min-h-\\[420px\\] { min-height:420px; } .sr-overview-page .lg\\:text-5xl { font-size:48px; }
    .sr-overview-page .lg\\:bottom-7 { bottom:28px; } .sr-overview-page .lg\\:left-14 { left:56px; } .sr-overview-page .lg\\:right-14 { right:56px; }
    .sr-overview-page .lg\\:grid-cols-3 { grid-template-columns:repeat(3,minmax(0,1fr)); }
  }
  @media(min-width:1280px) { .sr-overview-page .xl\\:grid-cols-4 { grid-template-columns:repeat(4,minmax(0,1fr)); } .sr-overview-page .xl\\:grid-cols-\\[1\\.5fr_1fr\\] { grid-template-columns:1.5fr 1fr; } }
  @media(max-width:639px) {
    .sr-overview-page { padding:18px 14px; }
    .sr-overview-page .grid-cols-2 { grid-template-columns:repeat(2,minmax(0,1fr)); }
    .sr-overview-page .rounded-3xl { border-radius:18px; }
    .sr-overview-page h1 { overflow-wrap:anywhere; }
    .sr-overview-page section .absolute.bottom-5 { bottom:14px;left:16px;right:16px; }
  }
  .sr-overview-page { color:#172033; background:#f3f6fb; font-family:Inter,ui-sans-serif,system-ui,sans-serif; }
  .sr-overview-page > div { max-width:1440px; }
  .sr-overview-page section { border-radius:26px; }
  .sr-overview-page h1 { letter-spacing:-.04em; }
  .sr-overview-page button,.sr-overview-page a { outline-offset:3px; }
  .sr-overview-page button:focus-visible,.sr-overview-page a:focus-visible { outline:3px solid #38bdf8; }
  .sr-overview-page .sr-overview-loading { min-height:60vh; }
  .sr-overview-page .bg-white { box-shadow:0 8px 28px rgba(15,23,42,.045); }
  .sr-overview-page .rounded-2xl { border-radius:20px; }
  .sr-overview-page .rounded-xl { border-radius:14px; }
  .sr-overview-page section.relative.mb-8 { box-shadow:0 22px 55px rgba(15,40,75,.18); }
  .sr-overview-page section.relative.mb-8:after { content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(110deg,rgba(255,255,255,.04),transparent 42%,rgba(255,255,255,.09)); }
  .sr-overview-page section.relative.mb-8 > .relative { z-index:1; }
  @media(max-width:639px) { .sr-overview-page section.relative.mb-8 { min-height:610px; } .sr-overview-page section.relative.mb-8 .relative.grid { gap:16px; } }
`}
</style>

    </div>
  );
}
