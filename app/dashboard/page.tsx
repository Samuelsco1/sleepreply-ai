"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useBranding } from "@/lib/installation/use-branding";
import {
  MessageSquare, Users, Bot, Zap, ArrowUpRight, ArrowRight, Inbox, Brain,
  Plug, Settings, Sparkles, Loader2, RefreshCw, ChevronLeft, ChevronRight,
  CheckCircle2, Clock3, Activity, ShieldCheck, Headphones, Camera, Send,
  Mail, Globe, TrendingUp, CircleHelp, AlertCircle, Contact,
  Search, Bell, Layers3, BookOpen, CirclePlus
} from "lucide-react";

type Workspace = { id: string; name: string };
type Conversation = {
  id: string; channel: string; status: string; ai_enabled: boolean;
  human_takeover: boolean; last_message_at: string | null; created_at: string;
  customer_id: string | null;
};
type Customer = { id: string; full_name: string | null; email: string | null; channel: string | null };
type Message = {
  id: string; conversation_id: string; sender_type: string; message_text: string;
  delivery_status: string; ai_generated: boolean; created_at: string;
};
type Channel = { id: string; channel: string; account_name: string | null; is_connected: boolean; is_enabled: boolean };
type AISettings = { business_name: string | null; ai_mode: string | null };
type DashboardStats = {
  conversations: number; openConversations: number; customers: number;
  totalMessages: number; aiReplies: number; humanReplies: number; activeChannels: number;
};

const slides = [
  { eyebrow: "YOUR BUSINESS NEVER SLEEPS", title: "Turn every message", highlight: "into a paying customer.", description: "Let AI handle customer conversations, answer questions, qualify leads and close more deals, 24/7 — even when you sleep.", badge: "AI CUSTOMER ASSISTANT", primary: "Open Inbox", primaryLink: "/dashboard/inbox", secondary: "Configure AI", secondaryLink: "/dashboard/automation", visual: "chat" },
  { eyebrow: "SMART AUTOMATION", title: "Never miss a lead", highlight: "or a customer again.", description: "Automate repetitive questions, maintain your brand voice and keep conversations moving while your team focuses on growth.", badge: "INTELLIGENT AUTO-REPLIES", primary: "Explore Automation", primaryLink: "/dashboard/automation", secondary: "Train Your AI", secondaryLink: "/dashboard/knowledge", visual: "automation" },
  { eyebrow: "ONE INBOX. EVERY CHANNEL.", title: "Bring every conversation", highlight: "into one workspace.", description: "Manage supported messaging channels from one central inbox and deliver a consistent customer experience.", badge: "MULTI-CHANNEL MESSAGING", primary: "View Integrations", primaryLink: "/dashboard/integrations", secondary: "View Conversations", secondaryLink: "/dashboard/inbox", visual: "channels" },
];

const channelIcons: Record<string, typeof MessageSquare> = {
  whatsapp: MessageSquare, instagram: Camera, facebook: Users, messenger: Contact,
  telegram: Send, email: Mail, website: Globe, x: MessageSquare,
};
const channelColors: Record<string, string> = {
  whatsapp: "green", instagram: "pink", facebook: "blue", messenger: "blue",
  telegram: "cyan", email: "orange", website: "purple", x: "gray",
};
const zeroStats: DashboardStats = { conversations: 0, openConversations: 0, customers: 0, totalMessages: 0, aiReplies: 0, humanReplies: 0, activeChannels: 0 };

function formatChannel(channel: string) {
  if (!channel) return "Messaging";
  return channel.charAt(0).toUpperCase() + channel.slice(1);
}
function formatTime(date: string | null) {
  if (!date) return "No activity yet";
  const time = new Date(date);
  if (Number.isNaN(time.getTime())) return "Unknown activity";
  const mins = Math.floor((Date.now() - time.getTime()) / 60000);
  if (mins < 0) return time.toLocaleDateString();
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`;
  if (mins < 10080) return `${Math.floor(mins / 1440)}d ago`;
  return time.toLocaleDateString();
}

function StatCard({ title, value, description, icon: Icon, tone, href }: {
  title: string; value: number | string; description: string; icon: typeof MessageSquare;
  tone: string; href: string;
}) {
  return <Link href={href} className="ov-stat">
    <div className={`ov-stat-icon ${tone}`}><Icon size={22}/></div>
    <div className="ov-stat-content"><strong>{value.toLocaleString?.() ?? value}</strong><span>{title}</span><small>{description}</small></div>
    <ArrowUpRight className="ov-stat-arrow" size={16}/>
  </Link>;
}

function EmptyState({ icon: Icon, title, description, href, action }: {
  icon: typeof MessageSquare; title: string; description: string; href: string; action: string;
}) {
  return <div className="ov-empty"><div className="ov-empty-icon"><Icon size={27}/></div><h3>{title}</h3><p>{description}</p><Link href={href} className="ov-button ov-button-primary">{action}<ArrowRight size={15}/></Link></div>;
}

export default function DashboardOverview() {
  const { branding } = useBranding();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [aiSettings, setAISettings] = useState<AISettings | null>(null);
  const [stats, setStats] = useState<DashboardStats>(zeroStats);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [range, setRange] = useState("7");

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Your session has expired. Please sign in again.");

      const { data: workspaceData, error: workspaceError } = await supabase
        .from("workspaces").select("id, name").eq("owner_id", user.id).maybeSingle();
      if (workspaceError) throw workspaceError;

      if (!workspaceData) {
        setWorkspace(null); setStats(zeroStats); setConversations([]); setCustomers([]);
        setChannels([]); setAISettings(null); return;
      }
      setWorkspace(workspaceData);
      const workspaceId = workspaceData.id;

      const [conversationResult, customerResult, messageResult, channelResult, aiResult] = await Promise.all([
        supabase.from("conversations")
          .select("id, channel, status, ai_enabled, human_takeover, last_message_at, created_at, customer_id")
          .eq("workspace_id", workspaceId).order("last_message_at", { ascending: false, nullsFirst: false }).limit(10),
        supabase.from("customers").select("id, full_name, email, channel")
          .eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(1000),
        supabase.from("messages")
          .select("id, conversation_id, sender_type, message_text, delivery_status, ai_generated, created_at")
          .eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(1000),
        supabase.from("connected_channels_safe")
          .select("id, channel, account_name, is_connected, is_enabled").eq("workspace_id", workspaceId),
        supabase.from("ai_settings").select("business_name, ai_mode").eq("workspace_id", workspaceId).maybeSingle(),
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
      setConversations(conversationData); setCustomers(customerData); setChannels(channelData); setAISettings(aiResult.data);
      setStats({
        conversations: conversationData.length,
        openConversations: conversationData.filter(c => c.status === "open").length,
        customers: customerData.length,
        totalMessages: messageData.length,
        aiReplies: messageData.filter(m => m.sender_type === "ai" || m.ai_generated).length,
        humanReplies: messageData.filter(m => m.sender_type === "agent").length,
        activeChannels: channelData.filter(c => c.is_connected && c.is_enabled).length,
      });
    } catch (err) {
      console.error("Overview dashboard error:", err);
      setError(err instanceof Error ? err.message : "Unable to load your dashboard.");
    } finally { setLoading(false); setRefreshing(false); }
  }, [supabase]);

  useEffect(() => { void loadDashboard(); }, [loadDashboard]);
  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => setSlideIndex(i => (i + 1) % slides.length), 7000);
    return () => window.clearInterval(timer);
  }, [autoPlay]);

  const customerName = (id: string | null) => {
    if (!id) return "Unknown customer";
    const customer = customers.find(c => c.id === id);
    return customer?.full_name || customer?.email || "Customer";
  };
  const currentSlide = slides[slideIndex];
  const aiMode = aiSettings?.ai_mode === "full_auto" ? "Full auto-reply mode"
    : aiSettings?.ai_mode === "suggestions_only" ? "Suggestions only mode"
    : aiSettings?.ai_mode === "outside_hours" ? "Outside business hours mode" : "AI settings not configured";

  if (loading) return <div className="ov-loading"><Loader2 className="animate-spin" size={30}/><p>Preparing your {branding.companyName || "business"} dashboard…</p></div>;

  return <div className="sr-overview-page" style={{ "--brand-primary": branding.primaryColor, "--brand-secondary": branding.secondaryColor } as CSSProperties}>
    <div className="ov-page-header">
      <div><div className="ov-eyebrow"><Sparkles size={14}/> {(branding.companyName || "Your Business").toUpperCase()} WORKSPACE</div>
        <h1>{workspace?.name ? `Welcome to ${workspace.name}` : `Welcome to ${branding.companyName || "your business"}`}</h1>
        <p>Your conversations, automation and customer activity in one place.</p></div>
      <div className="ov-header-actions"><div className="ov-search"><Search size={16}/><span>Search your workspace</span><kbd>⌘ K</kbd></div>
        <button className="ov-icon-button" aria-label="Notifications"><Bell size={18}/><i/></button>
        <button onClick={() => void loadDashboard(true)} disabled={refreshing} className="ov-button ov-button-light"><RefreshCw size={15} className={refreshing ? "animate-spin" : ""}/>Refresh</button></div>
    </div>
    {error && <div className="ov-error"><AlertCircle size={18}/><span>{error}</span><button onClick={() => void loadDashboard()}>Retry</button></div>}

    <section className={`ov-hero ov-hero-${slideIndex}`} onMouseEnter={() => setAutoPlay(false)} onMouseLeave={() => setAutoPlay(true)}>
      <div className="ov-hero-orb ov-orb-one"/><div className="ov-hero-orb ov-orb-two"/>
      <div className="ov-hero-copy"><div className="ov-hero-badge"><Sparkles size={13}/>{currentSlide.badge}</div>
        <small>{currentSlide.eyebrow}</small><h2>{currentSlide.title}<span>{currentSlide.highlight}</span></h2>
        <p>{currentSlide.description}</p><div className="ov-hero-buttons">
          <Link href={currentSlide.primaryLink} className="ov-button ov-button-white">{currentSlide.primary}<ArrowRight size={15}/></Link>
          <Link href={currentSlide.secondaryLink} className="ov-button ov-button-glass">{currentSlide.secondary}<Settings size={15}/></Link>
        </div></div>
      <div className="ov-hero-visual"><div className="ov-float ov-float-wa"><MessageSquare size={23}/></div><div className="ov-float ov-float-ig"><Camera size={23}/></div><div className="ov-float ov-float-tg"><Send size={22}/></div><div className="ov-float ov-float-mail"><Mail size={22}/></div>
        <div className="ov-robot"><div className="ov-robot-face"><i/><i/><b/></div><div className="ov-robot-body">{branding.logoUrl ? <img src={branding.logoUrl} alt={`${branding.companyName} logo`} className="ov-brand-logo" /> : <Bot size={20}/>}<span>{branding.companyName || "AI Assistant"}</span></div></div>
        <div className="ov-chat-preview"><div className="ov-chat-top"><span className="ov-chat-avatar"><Bot size={17}/></span><div><strong>AI Assistant</strong><small>Online now</small></div><span className="ov-online-dot"/></div><div className="ov-chat-bubble">Hi! How can I help you today?</div><div className="ov-chat-bubble ov-chat-reply">I can help with that! ✨</div></div></div>
      <button className="ov-slide-arrow ov-slide-left" onClick={() => setSlideIndex((slideIndex + slides.length - 1) % slides.length)} aria-label="Previous slide"><ChevronLeft size={19}/></button>
      <button className="ov-slide-arrow ov-slide-right" onClick={() => setSlideIndex((slideIndex + 1) % slides.length)} aria-label="Next slide"><ChevronRight size={19}/></button>
      <div className="ov-dots">{slides.map((_,i)=><button key={i} onClick={()=>setSlideIndex(i)} aria-label={`Slide ${i+1}`} className={i===slideIndex?"active":""}/>)}</div>
    </section>

    <div className="ov-stats-grid">
      <StatCard title="Conversations" value={stats.conversations} description="Recent workspace conversations" icon={MessageSquare} tone="blue" href="/dashboard/inbox"/>
      <StatCard title="Customers" value={stats.customers} description="Workspace contacts" icon={Users} tone="green" href="/dashboard/contacts"/>
      <StatCard title="AI Replies" value={stats.aiReplies} description="AI-generated messages" icon={Bot} tone="purple" href="/dashboard/automation"/>
      <StatCard title="Open Conversations" value={stats.openConversations} description="Marked as open" icon={Inbox} tone="orange" href="/dashboard/inbox"/>
      <StatCard title="Connected Channels" value={stats.activeChannels} description="Enabled and connected" icon={Layers3} tone="pink" href="/dashboard/integrations"/>
    </div>

    <div className="ov-main-grid">
      <section className="ov-panel ov-recent"><div className="ov-panel-heading"><div><h2>Recent Conversations</h2><p>Latest customer activity from your workspace.</p></div><Link href="/dashboard/inbox" className="ov-text-link">View inbox <ArrowRight size={14}/></Link></div>
        {conversations.length===0 ? <EmptyState icon={MessageSquare} title="No conversations yet" description="Connect a messaging channel to start receiving customer conversations for your business." href="/dashboard/integrations" action="Connect a channel"/> :
        <div className="ov-conversation-list">{conversations.slice(0,7).map(c=>{const Icon=channelIcons[c.channel?.toLowerCase()]||MessageSquare;return <Link key={c.id} href={`/dashboard/inbox?conversation=${c.id}`} className="ov-conversation-row">
          <div className={`ov-channel-icon ${channelColors[c.channel?.toLowerCase()]||"purple"}`}><Icon size={19}/></div><div className="ov-conversation-copy"><strong>{customerName(c.customer_id)}</strong><p>{formatChannel(c.channel)} · {formatTime(c.last_message_at)}</p></div>
          <div className="ov-conversation-status"><span className={`ov-status-pill ${c.status==="open"?"open":c.status==="needs_human"?"human":"closed"}`}>{c.status==="needs_human"?"Needs human":c.status||"Unknown"}</span>{c.human_takeover?<small className="human">Human takeover</small>:c.ai_enabled?<small className="ai">AI enabled</small>:null}</div><ArrowUpRight size={14} className="ov-row-arrow"/></Link>})}</div>}
      </section>
      <section className="ov-panel ov-activity"><div className="ov-panel-heading"><div><h2>Message Activity</h2><p>Messaging performance snapshot</p></div><select value={range} onChange={e=>setRange(e.target.value)} className="ov-select"><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></div>
        <div className="ov-chart"><div className="ov-chart-y"><span>1,000</span><span>750</span><span>500</span><span>250</span><span>0</span></div><svg viewBox="0 0 420 190" preserveAspectRatio="none" role="img" aria-label="Illustrative message activity chart"><defs><linearGradient id="ov-chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5578ff" stopOpacity=".35"/><stop offset="100%" stopColor="#5578ff" stopOpacity=".02"/></linearGradient></defs>{[18,57,96,135,174].map(y=><line key={y} x1="0" y1={y} x2="420" y2={y} stroke="#edf1fa" strokeDasharray="3 4"/>)}<path d="M0 143 C35 111 52 85 90 117 S143 140 177 74 S230 45 262 85 S318 102 345 40 S390 72 420 52 L420 180 L0 180 Z" fill="url(#ov-chart-fill)"/><path d="M0 143 C35 111 52 85 90 117 S143 140 177 74 S230 45 262 85 S318 102 345 40 S390 72 420 52" fill="none" stroke="#5578ff" strokeWidth="3"/><circle cx="345" cy="40" r="6" fill="#5578ff" stroke="white" strokeWidth="3"/></svg><div className="ov-chart-tooltip">{stats.totalMessages.toLocaleString()} messages</div></div><div className="ov-chart-x"><span>Day 1</span><span>Day 2</span><span>Day 3</span><span>Day 4</span><span>Day 5</span><span>Day 6</span><span>Today</span></div>
        <div className="ov-chart-summary"><div><small>Messages loaded</small><strong>{stats.totalMessages.toLocaleString()}</strong></div><div><small>AI reply share</small><strong>{stats.totalMessages?Math.round(stats.aiReplies/stats.totalMessages*100):0}%</strong></div></div>
      </section>
      <section className="ov-panel ov-ai-panel"><div className="ov-panel-heading"><div><h2>AI Assistant</h2><p>Workspace AI configuration</p></div><span className={`ov-status-pill ${aiSettings?"open":"human"}`}>{aiSettings?"Configured":"Setup needed"}</span></div>
        <div className="ov-ai-profile"><div className="ov-ai-avatar"><Bot size={27}/><i/></div><div><strong>{aiSettings?.business_name||"Your AI Assistant"}</strong><small>{aiMode}</small></div></div>
        <div className="ov-ai-state"><span><ShieldCheck size={17}/> AI configuration</span><b className={aiSettings?"configured":"not-configured"}>{aiSettings?"Ready":"Not configured"}</b></div>
        <Link href="/dashboard/automation" className="ov-button ov-button-primary ov-full-button">Configure AI Assistant <ArrowRight size={15}/></Link>
        <div className="ov-ai-metrics"><div><span><Bot size={16}/>AI replies</span><strong>{stats.aiReplies.toLocaleString()}</strong></div><div><span><Headphones size={16}/>Human replies</span><strong>{stats.humanReplies.toLocaleString()}</strong></div></div>
      </section>
    </div>

    <div className="ov-insight-priority-grid">
      <section className="ov-panel ov-priorities">
        <div className="ov-panel-heading">
          <div><h2>Today&apos;s Priorities</h2><p>Suggested actions based on your live workspace activity.</p></div>
          <span className="ov-priority-count">{Math.max(0, 3 - (stats.activeChannels > 0 ? 1 : 0) - (aiSettings ? 1 : 0))}</span>
        </div>
        <div className="ov-priority-list">
          {!stats.activeChannels && <Link href="/dashboard/integrations" className="ov-priority-item"><span className="ov-priority-check"/><span><strong>Connect your first messaging channel</strong><small>Start receiving customer conversations</small></span><ArrowRight size={15}/></Link>}
          {!aiSettings && <Link href="/dashboard/automation" className="ov-priority-item"><span className="ov-priority-check"/><span><strong>Configure your AI assistant</strong><small>Set its reply style and automation mode</small></span><ArrowRight size={15}/></Link>}
          {stats.openConversations > 0 && <Link href="/dashboard/inbox" className="ov-priority-item"><span className="ov-priority-check"/><span><strong>Review open conversations</strong><small>{stats.openConversations} conversation(s) may need attention</small></span><ArrowRight size={15}/></Link>}
          {stats.activeChannels > 0 && aiSettings && stats.openConversations === 0 && <Link href="/dashboard/analytics" className="ov-priority-item"><span className="ov-priority-check done"/><span><strong>Your workspace is ready</strong><small>Review messaging activity and improve your AI</small></span><ArrowRight size={15}/></Link>}
          {stats.totalMessages === 0 && <Link href="/dashboard/knowledge" className="ov-priority-item"><span className="ov-priority-check"/><span><strong>Add knowledge to your AI</strong><small>Help it answer customer questions accurately</small></span><ArrowRight size={15}/></Link>}
        </div>
      </section>
      <section className="ov-panel ov-customer-insight">
        <div className="ov-panel-heading"><div><h2>Customer Insight</h2><p>Snapshot from your customer records</p></div><Users size={20}/></div>
        <div className="ov-insight-number"><strong>{stats.customers.toLocaleString()}</strong><span>customers in your workspace</span></div>
        <div className="ov-insight-metrics">
          <div><span>Conversations</span><strong>{stats.conversations.toLocaleString()}</strong></div>
          <div><span>Open threads</span><strong>{stats.openConversations.toLocaleString()}</strong></div>
          <div><span>Connected channels</span><strong>{stats.activeChannels.toLocaleString()}</strong></div>
        </div>
        <div className="ov-insight-tip"><Sparkles size={16}/><p>{stats.activeChannels === 0 ? "Connect a messaging account to start building customer engagement insights." : stats.totalMessages === 0 ? "Your channels are connected. New messages will help build activity insights here." : "Keep response times fast and train your AI with your business knowledge to improve customer experience."}</p></div>
        <Link href="/dashboard/contacts" className="ov-button ov-button-light ov-full-button">View customer records <ArrowRight size={15}/></Link>
      </section>
    </div>

    <div className="ov-bottom-grid">
      <section className="ov-panel ov-channels"><div className="ov-panel-heading"><div><h2>Connected Channels</h2><p>Messaging accounts configured in your workspace.</p></div><Link href="/dashboard/integrations" className="ov-text-link">Manage <ArrowRight size={14}/></Link></div>
        {channels.length===0?<EmptyState icon={Plug} title="No channels configured" description="Connect supported platforms to bring conversations into your business workspace." href="/dashboard/integrations" action="Explore integrations"/>:<div className="ov-channel-grid">{channels.map(c=>{const Icon=channelIcons[c.channel?.toLowerCase()]||MessageSquare;const connected=c.is_connected&&c.is_enabled;return <div className="ov-channel-card" key={c.id}><div className={`ov-channel-icon ${channelColors[c.channel?.toLowerCase()]||"purple"}`}><Icon size={21}/></div><strong>{formatChannel(c.channel)}</strong><small>{c.account_name||"Messaging account"}</small><span className={connected?"connected":"disconnected"}><i/>{connected?"Connected":"Inactive"}</span></div>})}</div>}
      </section>
      <section className="ov-panel ov-quick"><div className="ov-panel-heading"><div><h2>Quick Actions</h2><p>Jump into your key workspace tools.</p></div></div><div className="ov-quick-grid">
        <Link href="/dashboard/automation" className="ov-quick-card blue"><Zap size={23}/><strong>Automate Replies</strong><small>Set response rules</small></Link>
        <Link href="/dashboard/knowledge" className="ov-quick-card purple"><BookOpen size={23}/><strong>Train Your AI</strong><small>Add business knowledge</small></Link>
        <Link href="/dashboard/integrations" className="ov-quick-card green"><CirclePlus size={23}/><strong>Add Channel</strong><small>Connect a platform</small></Link>
        <Link href="/dashboard/team" className="ov-quick-card orange"><Users size={23}/><strong>Invite Team</strong><small>Collaborate together</small></Link>
      </div></section>
    </div>
    <section className="ov-footer-cta"><div className="ov-footer-icon"><TrendingUp size={24}/></div><div><h2>Ready to improve your customer experience?</h2><p>Teach your assistant about your business, connect messaging channels and configure automated responses.</p></div><div className="ov-footer-actions"><Link href="/dashboard/knowledge" className="ov-button ov-button-primary">Train your AI <ArrowRight size={15}/></Link><Link href="/dashboard/settings" className="ov-button ov-button-light"><Settings size={15}/>Settings</Link></div></section>
    <footer className="ov-footer"><span>{branding.companyName || "Your Business"} · Intelligent customer messaging</span><Link href="/dashboard/help"><CircleHelp size={14}/> Help & Support</Link></footer>
  </div>;
}
