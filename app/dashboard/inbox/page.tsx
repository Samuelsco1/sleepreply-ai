"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useInboxConversations } from "@/hooks/use-inbox-conversations";
type IconProps = { size?: number; className?: string; style?: React.CSSProperties };
function InlineIcon({ name, size = 18, className, style }: IconProps & { name: string }) {
  const paths: Record<string, string> = {
    Search: `<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>`,
    Plus: `<path d="M12 5v14M5 12h14"/>`,
    MoreHorizontal: `<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>`,
    Phone: `<path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 11 18a19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 3.2 2 2 0 0 1 4.1 1h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 1.9L7.7 8.7a16 16 0 0 0 5.6 5.6l1.3-1.3a2 2 0 0 1 1.9-.6l2.8.5a2 2 0 0 1 1.7 2z"/>`,
    Video: `<rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>`,
    Paperclip: `<path d="m21 11.5-8.5 8.5a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8-8"/>`,
    Smile: `<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>`,
    Send: `<path d="m22 2-7 20-4-9-9-4zM22 2 11 13"/>`,
    Sparkles: `<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>`,
    Bot: `<rect x="4" y="7" width="16" height="13" rx="3"/><path d="M12 3v4M8 12h.01M16 12h.01M8 16h8"/>`,
    CheckCheck: `<path d="m2 12 4 4 8-8M10 12l4 4 8-8"/>`,
    Check: `<path d="m5 12 4 4L19 6"/>`,
    Clock: `<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>`,
    MessageSquare: `<path d="M21 15a4 4 0 0 1-4 4H7l-4 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/>`,
    Instagram: `<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>`,
    Mail: `<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>`,
    MessageCircle: `<path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9 9 0 0 1-4-.9L3 21l1.9-4A8.5 8.5 0 1 1 21 11.5z"/>`,
    ChevronDown: `<path d="m6 9 6 6 6-6"/>`,
    ChevronRight: `<path d="m9 18 6-6-6-6"/>`,
    ArrowLeft: `<path d="M19 12H5m7 7-7-7 7-7"/>`,
    X: `<path d="m18 6-12 12M6 6l12 12"/>`,
    User: `<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>`,
    Tag: `<path d="M20 13 11 22 2 13V2h11z"/><circle cx="7" cy="7" r="1"/>`,
    Zap: `<path d="m13 2-3 9H4l7 11 3-9h6z"/>`,
    CircleCheck: `<circle cx="12" cy="12" r="10"/><path d="m7 12 3 3 7-7"/>`,
    PanelRightClose: `<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18m-3-12-3 3 3 3"/>`,
    PanelRightOpen: `<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18m-3-12 3 3-3 3"/>`,
    RefreshCw: `<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5 9a7 7 0 0 1 12-2l3 5M4 12l3 5a7 7 0 0 0 12-2"/>`,
    ThumbsUp: `<path d="M7 10v11H3V10zM7 10l5-7a3 3 0 0 1 2 3l-1 4h5a2 2 0 0 1 2 2l-2 7a2 2 0 0 1-2 2H7"/>`,
    ThumbsDown: `<path d="M7 14V3H3v11zM7 14l5 7a3 3 0 0 0 2-3l-1-4h5a2 2 0 0 0 2-2l-2-7a2 2 0 0 0-2-2H7"/>`,
    Copy: `<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1"/>`,
    Edit3: `<path d="m12 20 9-9-4-4-9 9-1 5zM14 6l4 4"/>`,
    CalendarDays: `<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h2m4 0h2m-8 3h2"/>`,
    ShoppingBag: `<path d="M5 8h14l1 13H4zM9 8a3 3 0 0 1 6 0"/>`,
    TrendingUp: `<path d="m3 17 6-6 4 4 8-9M15 6h6v6"/>`,
    ShieldCheck: `<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/>`,
    Globe: `<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>`,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}
      style={{ flexShrink: 0, ...style }} aria-hidden="true">
      {name === "Instagram" ? <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".7" fill="currentColor"/></> : <path d={paths[name] || paths.MessageSquare} />}
    </svg>
  );
}
const Search = (props: IconProps) => <InlineIcon name="Search" {...props} />;
const Plus = (props: IconProps) => <InlineIcon name="Plus" {...props} />;
const MoreHorizontal = (props: IconProps) => <InlineIcon name="MoreHorizontal" {...props} />;
const Phone = (props: IconProps) => <InlineIcon name="Phone" {...props} />;
const Video = (props: IconProps) => <InlineIcon name="Video" {...props} />;
const Paperclip = (props: IconProps) => <InlineIcon name="Paperclip" {...props} />;
const Smile = (props: IconProps) => <InlineIcon name="Smile" {...props} />;
const Send = (props: IconProps) => <InlineIcon name="Send" {...props} />;
const Sparkles = (props: IconProps) => <InlineIcon name="Sparkles" {...props} />;
const Bot = (props: IconProps) => <InlineIcon name="Bot" {...props} />;
const CheckCheck = (props: IconProps) => <InlineIcon name="CheckCheck" {...props} />;
const Check = (props: IconProps) => <InlineIcon name="Check" {...props} />;
const Clock = (props: IconProps) => <InlineIcon name="Clock" {...props} />;
const MessageSquare = (props: IconProps) => <InlineIcon name="MessageSquare" {...props} />;
const Instagram = (props: IconProps) => <InlineIcon name="Instagram" {...props} />;
const Mail = (props: IconProps) => <InlineIcon name="Mail" {...props} />;
const MessageCircle = (props: IconProps) => <InlineIcon name="MessageCircle" {...props} />;
const ChevronDown = (props: IconProps) => <InlineIcon name="ChevronDown" {...props} />;
const ChevronRight = (props: IconProps) => <InlineIcon name="ChevronRight" {...props} />;
const ArrowLeft = (props: IconProps) => <InlineIcon name="ArrowLeft" {...props} />;
const X = (props: IconProps) => <InlineIcon name="X" {...props} />;
const User = (props: IconProps) => <InlineIcon name="User" {...props} />;
const Tag = (props: IconProps) => <InlineIcon name="Tag" {...props} />;
const Zap = (props: IconProps) => <InlineIcon name="Zap" {...props} />;
const CircleCheck = (props: IconProps) => <InlineIcon name="CircleCheck" {...props} />;
const PanelRightClose = (props: IconProps) => <InlineIcon name="PanelRightClose" {...props} />;
const PanelRightOpen = (props: IconProps) => <InlineIcon name="PanelRightOpen" {...props} />;
const RefreshCw = (props: IconProps) => <InlineIcon name="RefreshCw" {...props} />;
const ThumbsUp = (props: IconProps) => <InlineIcon name="ThumbsUp" {...props} />;
const ThumbsDown = (props: IconProps) => <InlineIcon name="ThumbsDown" {...props} />;
const Copy = (props: IconProps) => <InlineIcon name="Copy" {...props} />;
const Edit3 = (props: IconProps) => <InlineIcon name="Edit3" {...props} />;
const CalendarDays = (props: IconProps) => <InlineIcon name="CalendarDays" {...props} />;
const ShoppingBag = (props: IconProps) => <InlineIcon name="ShoppingBag" {...props} />;
const TrendingUp = (props: IconProps) => <InlineIcon name="TrendingUp" {...props} />;
const ShieldCheck = (props: IconProps) => <InlineIcon name="ShieldCheck" {...props} />;
const Globe = (props: IconProps) => <InlineIcon name="Globe" {...props} />;


/* -------------------------------------------------------
   TYPES
------------------------------------------------------- */

type Channel = "whatsapp" | "instagram" | "email" | "website";

type Message = {
  id: string;
  text: string;
  sender: "customer" | "agent" | "ai";
  time: string;
  status?: "sent" | "delivered" | "read";
};

type Conversation = {
  id: string;
  name: string;
  email: string;
  avatar: string;
  color: string;
  channel: Channel;
  subject: string;
  lastMessage: string;
  time: string;
  unread: number;
  status: "open" | "pending" | "resolved";
  messages: Message[];
  tags: string[];
  location: string;
  customerSince: string;
  orders: number;
  spent: string;
  sentiment: "positive" | "neutral" | "negative";
};

/* -------------------------------------------------------
   DEMO DATA
------------------------------------------------------- */

const initialConversations: Conversation[] = [
  {
    id: "1",
    name: "Sarah Mitchell",
    email: "sarah.mitchell@gmail.com",
    avatar: "SM",
    color: "#E8D9FF",
    channel: "whatsapp",
    subject: "Order delivery inquiry",
    lastMessage: "Thank you so much! Looking forward to it 😊",
    time: "2m",
    unread: 2,
    status: "open",
    location: "New York, USA",
    customerSince: "Jan 2025",
    orders: 8,
    spent: "$1,240",
    sentiment: "positive",
    tags: ["VIP", "Returning customer"],
    messages: [
      {
        id: "m1",
        text: "Hi there! I placed an order yesterday and wanted to check when it might arrive.",
        sender: "customer",
        time: "10:42 AM",
      },
      {
        id: "m2",
        text: "Hey Sarah! 👋 Thanks for reaching out. I'd be happy to check that for you.",
        sender: "agent",
        time: "10:43 AM",
        status: "read",
      },
      {
        id: "m3",
        text: "Your order #SP-2849 has been packed and is currently with our delivery partner. It's expected to arrive tomorrow by 5 PM.",
        sender: "agent",
        time: "10:44 AM",
        status: "read",
      },
      {
        id: "m4",
        text: "Oh that's wonderful! Can I get a tracking link?",
        sender: "customer",
        time: "10:46 AM",
      },
      {
        id: "m5",
        text: "Absolutely! Here's your tracking link: tracking.sleepreply.demo/SP-2849",
        sender: "agent",
        time: "10:47 AM",
        status: "read",
      },
      {
        id: "m6",
        text: "Thank you so much! Looking forward to it 😊",
        sender: "customer",
        time: "10:49 AM",
      },
    ],
  },
  {
    id: "2",
    name: "James Cooper",
    email: "james.cooper@outlook.com",
    avatar: "JC",
    color: "#D6F5E8",
    channel: "instagram",
    subject: "Product availability",
    lastMessage: "Do you have this in navy blue?",
    time: "8m",
    unread: 1,
    status: "open",
    location: "London, UK",
    customerSince: "Mar 2026",
    orders: 3,
    spent: "$460",
    sentiment: "neutral",
    tags: ["Product inquiry"],
    messages: [
      {
        id: "m1",
        text: "Hey! I saw your new collection on Instagram.",
        sender: "customer",
        time: "10:31 AM",
      },
      {
        id: "m2",
        text: "Hey James! Thanks for checking out our collection. What caught your eye?",
        sender: "agent",
        time: "10:32 AM",
        status: "read",
      },
      {
        id: "m3",
        text: "Do you have this in navy blue?",
        sender: "customer",
        time: "10:35 AM",
      },
    ],
  },
  {
    id: "3",
    name: "Emily Parker",
    email: "emily.parker@yahoo.com",
    avatar: "EP",
    color: "#FFE5D5",
    channel: "email",
    subject: "Refund request",
    lastMessage: "I appreciate your help with this.",
    time: "15m",
    unread: 0,
    status: "pending",
    location: "Toronto, Canada",
    customerSince: "Nov 2025",
    orders: 5,
    spent: "$820",
    sentiment: "negative",
    tags: ["Refund", "Priority"],
    messages: [
      {
        id: "m1",
        text: "Hello, I'd like to request a refund for my recent purchase.",
        sender: "customer",
        time: "10:10 AM",
      },
      {
        id: "m2",
        text: "Hi Emily, I'm sorry to hear that. Could you share your order number so I can look into this?",
        sender: "agent",
        time: "10:12 AM",
        status: "read",
      },
      {
        id: "m3",
        text: "It's order #SP-2711. The item arrived damaged.",
        sender: "customer",
        time: "10:14 AM",
      },
      {
        id: "m4",
        text: "I appreciate your help with this.",
        sender: "customer",
        time: "10:15 AM",
      },
    ],
  },
  {
    id: "4",
    name: "Daniel Brooks",
    email: "daniel.brooks@gmail.com",
    avatar: "DB",
    color: "#DDEBFF",
    channel: "whatsapp",
    subject: "Subscription question",
    lastMessage: "Sounds perfect, let's do it!",
    time: "32m",
    unread: 0,
    status: "open",
    location: "Austin, USA",
    customerSince: "Jun 2026",
    orders: 2,
    spent: "$189",
    sentiment: "positive",
    tags: ["Sales opportunity"],
    messages: [
      {
        id: "m1",
        text: "Hi, I'm interested in your monthly subscription.",
        sender: "customer",
        time: "9:52 AM",
      },
      {
        id: "m2",
        text: "Great to hear, Daniel! Our monthly plan is $29 and includes exclusive offers and free shipping.",
        sender: "agent",
        time: "9:55 AM",
        status: "read",
      },
      {
        id: "m3",
        text: "Sounds perfect, let's do it!",
        sender: "customer",
        time: "10:01 AM",
      },
    ],
  },
  {
    id: "5",
    name: "Olivia Bennett",
    email: "olivia.bennett@gmail.com",
    avatar: "OB",
    color: "#FCE2ED",
    channel: "website",
    subject: "Product recommendation",
    lastMessage: "Which one would you recommend?",
    time: "1h",
    unread: 0,
    status: "open",
    location: "Sydney, Australia",
    customerSince: "Aug 2026",
    orders: 1,
    spent: "$120",
    sentiment: "neutral",
    tags: ["New customer"],
    messages: [
      {
        id: "m1",
        text: "I'm looking for a gift for my sister.",
        sender: "customer",
        time: "9:00 AM",
      },
      {
        id: "m2",
        text: "That's lovely! I'd be happy to help you find something special.",
        sender: "agent",
        time: "9:01 AM",
        status: "read",
      },
      {
        id: "m3",
        text: "Which one would you recommend?",
        sender: "customer",
        time: "9:05 AM",
      },
    ],
  },
  {
    id: "6",
    name: "Michael Foster",
    email: "michael.foster@icloud.com",
    avatar: "MF",
    color: "#E3E8FF",
    channel: "instagram",
    subject: "Shipping to Europe",
    lastMessage: "Awesome, thanks for confirming!",
    time: "2h",
    unread: 0,
    status: "resolved",
    location: "Berlin, Germany",
    customerSince: "Feb 2026",
    orders: 4,
    spent: "$650",
    sentiment: "positive",
    tags: ["International"],
    messages: [
      {
        id: "m1",
        text: "Do you ship to Germany?",
        sender: "customer",
        time: "Yesterday",
      },
      {
        id: "m2",
        text: "Yes! We ship internationally to Germany. Delivery usually takes 5–7 business days.",
        sender: "agent",
        time: "Yesterday",
        status: "read",
      },
      {
        id: "m3",
        text: "Awesome, thanks for confirming!",
        sender: "customer",
        time: "Yesterday",
      },
    ],
  },
];

const channelDetails: Record<
  Channel,
  { label: string; icon: React.ElementType; color: string }
> = {
  whatsapp: {
    label: "WhatsApp",
    icon: MessageCircle,
    color: "#25D366",
  },
  instagram: {
    label: "Instagram",
    icon: Instagram,
    color: "#E4405F",
  },
  email: {
    label: "Email",
    icon: Mail,
    color: "#EA4335",
  },
  website: {
    label: "Website",
    icon: Globe,
    color: "#6366F1",
  },
};

/* -------------------------------------------------------
   MAIN COMPONENT
------------------------------------------------------- */

export default function InboxPage() {
  const { conversations: liveInbox, loading: inboxLoading, error: inboxError, refresh: refreshInbox } = useInboxConversations();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState("");

  // Convert real Supabase inbox summaries into the existing UI's conversation model.
  // The API currently returns the latest message preview, not the full message history.
  useEffect(() => {
    const mapped: Conversation[] = liveInbox.map((item, index) => {
      const rawStatus = (item.status || "open").toLowerCase();
      const status: Conversation["status"] = rawStatus === "resolved" || rawStatus === "closed"
        ? "resolved"
        : rawStatus === "pending" || rawStatus === "needs_human"
          ? "pending"
          : "open";
      const rawChannel = (item.channel || "website").toLowerCase();
      // Keep mapped values aligned with the Channel union and channelDetails.
      // Messenger/Telegram are not currently represented in this Inbox UI,
      // so they safely fall back to the Website channel display.
      const channel: Channel =
        rawChannel === "whatsapp"
          ? "whatsapp"
          : rawChannel === "instagram"
            ? "instagram"
            : rawChannel === "email"
              ? "email"
              : "website";
      const latest = item.latestMessage;
      const sender: Message["sender"] = latest?.senderType === "customer" ? "customer"
        : latest?.senderType === "ai" ? "ai" : "agent";
      const messageDate = latest?.createdAt ? new Date(latest.createdAt) : new Date(item.updated_at || item.created_at || Date.now());
      const time = Number.isNaN(messageDate.getTime()) ? "" : messageDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const name = item.customer?.name?.trim() || item.customer?.email || item.customer?.phone || "Inbox customer";
      return {
        id: item.id,
        name,
        email: item.customer?.email || "",
        avatar: name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "CU",
        color: ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899"][index % 5],
        channel,
        subject: "Customer conversation",
        lastMessage: latest?.text || "No messages yet",
        time,
        unread: 0,
        status,
        messages: latest ? [{ id: latest.id, text: latest.text, sender, time, status: latest.deliveryStatus === "read" ? "read" : latest.deliveryStatus === "delivered" ? "delivered" : "sent" }] : [],
        tags: [],
        location: "",
        customerSince: item.created_at ? new Date(item.created_at).toLocaleDateString() : "",
        orders: 0,
        spent: "—",
        sentiment: "neutral",
      };
    });
    setConversations(mapped);
    if (mapped.length && !mapped.some((conversation) => conversation.id === selectedId)) {
      setSelectedId(mapped[0].id);
    }
    if (!mapped.length) setSelectedId("");
  }, [liveInbox]);
  // Load the full persisted message history whenever the selected conversation changes.
  // The conversation list API only supplies the latest-message preview.
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    if (!selectedId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(selectedId)) {
      return;
    }

    let cancelled = false;

    async function loadConversationMessages() {
      setHistoryLoading(true);
      try {
        const response = await fetch(
          `/api/inbox/conversations/${encodeURIComponent(selectedId)}/messages`,
          { method: "GET", credentials: "same-origin", cache: "no-store" }
        );
        const result = (await response.json().catch(() => null)) as
          | { success?: boolean; messages?: Record<string, unknown>[]; error?: string }
          | null;

        if (!response.ok || !result?.success || !Array.isArray(result.messages)) {
          throw new Error(result?.error || `Unable to load message history (${response.status}).`);
        }

        const loadedMessages: Message[] = result.messages.map((row, index) => {
          const rawSender = String(row.sender_type ?? row.sender ?? row.role ?? "").toLowerCase();
          const sender: Message["sender"] =
            rawSender === "customer" || rawSender === "user" || rawSender === "contact"
              ? "customer"
              : rawSender === "ai" || rawSender === "assistant"
                ? "ai"
                : "agent";
          const rawText = row.content ?? row.message_text ?? row.body ?? row.text ?? "";
          const createdAt = row.created_at ? new Date(String(row.created_at)) : null;
          const time = createdAt && !Number.isNaN(createdAt.getTime())
            ? createdAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            : "";
          const delivery = String(row.delivery_status ?? "").toLowerCase();
          const status: Message["status"] = delivery === "read"
            ? "read"
            : delivery === "delivered"
              ? "delivered"
              : "sent";

          return {
            id: String(row.id ?? `${selectedId}-${index}`),
            text: String(rawText),
            sender,
            time,
            status,
          };
        });

        if (!cancelled) {
          setConversations((previous) =>
            previous.map((conversation) =>
              conversation.id === selectedId
                ? {
                    ...conversation,
                    messages: loadedMessages,
                    lastMessage: loadedMessages.at(-1)?.text || conversation.lastMessage,
                  }
                : conversation
            )
          );
        }
      } catch (error) {
        if (!cancelled) {
          notify(
            error instanceof Error
              ? error.message
              : "Unable to load conversation messages."
          );
        }
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    }

    void loadConversationMessages();
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [draft, setDraft] = useState("");
  const [aiEnabled, setAiEnabled] = useState(true);
  const [showCustomerPanel, setShowCustomerPanel] = useState(true);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [showAiSuggestions, setShowAiSuggestions] = useState(true);
  const [toast, setToast] = useState("");
  const [moreMenu, setMoreMenu] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedConversation = conversations.find(
    (conversation) => conversation.id === selectedId
  );

  const filteredConversations = useMemo(() => {
    return conversations.filter((conversation) => {
      const matchesSearch =
        conversation.name.toLowerCase().includes(search.toLowerCase()) ||
        conversation.email.toLowerCase().includes(search.toLowerCase()) ||
        conversation.lastMessage.toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === "all" ||
        conversation.status === filter ||
        (filter === "unread" && conversation.unread > 0);

      return matchesSearch && matchesFilter;
    });
  }, [conversations, search, filter]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedConversation?.messages.length]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2500);
  }

  function selectConversation(id: string) {
    setSelectedId(id);
    setShowMobileChat(true);

    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === id ? { ...conversation, unread: 0 } : conversation
      )
    );
  }

  async function sendMessage() {
    const messageText = draft.trim();
    if (!messageText || !selectedConversation) return;

    // Demo conversations use non-UUID IDs and are not database records.
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(selectedId)) {
      notify("Select a real Supabase conversation before saving a reply.");
      return;
    }

    try {
      const response = await fetch(
        `/api/inbox/conversations/${encodeURIComponent(selectedId)}/messages`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: messageText }),
        }
      );

      const result = (await response.json().catch(() => null)) as
        | { success?: boolean; message?: Record<string, unknown>; error?: string; warning?: string }
        | null;

      if (!response.ok || !result?.success || !result.message) {
        throw new Error(result?.error || "Message could not be saved.");
      }

      const saved = result.message;
      const createdAt = saved.created_at ? new Date(String(saved.created_at)) : new Date();
      const newMessage: Message = {
        id: String(saved.id ?? Date.now()),
        text: String(saved.content ?? saved.message_text ?? saved.body ?? messageText),
        sender: "agent",
        time: createdAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        status: "sent",
      };

      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === selectedId
            ? {
                ...conversation,
                messages: [...conversation.messages, newMessage],
                lastMessage: newMessage.text,
                time: "now",
              }
            : conversation
        )
      );

      setDraft("");
      setShowAiSuggestions(false);
      notify(result.warning || "Reply saved to Supabase. External channel delivery is not connected yet.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Message could not be saved.");
    }
  }

  function resolveConversation() {
    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === selectedId
          ? { ...conversation, status: "resolved" }
          : conversation
      )
    );

    notify("Conversation marked as resolved");
  }

  function reopenConversation() {
    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === selectedId
          ? { ...conversation, status: "open" }
          : conversation
      )
    );

    notify("Conversation reopened");
  }

  async function generateAiReply() {
    if (!selectedConversation) return;

    // This inbox currently uses sample conversations (IDs "1" through "6").
    // The AI API only accepts conversation records saved in Supabase.
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(selectedConversation.id)) {
      notify("This is a demo conversation. Connect the inbox to Supabase conversations to use live AI.");
      return;
    }

    const latestCustomerMessage = [...selectedConversation.messages]
      .reverse()
      .find((message) => message.sender === "customer")?.text.trim();

    if (!latestCustomerMessage) {
      notify("No customer message found to generate a reply.");
      return;
    }

    setAiLoading(true);

    try {
      const response = await fetch("/api/ai/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          conversationId: selectedConversation.id,
          customerMessage: latestCustomerMessage,
        }),
      });

      const result = (await response.json().catch(() => null)) as
        | {
            success?: boolean;
            reply?: string;
            error?: string;
            note?: string;
            shouldEscalate?: boolean;
            escalationReason?: string | null;
          }
        | null;

      if (!response.ok || !result?.success || !result.reply) {
        throw new Error(
          result?.error ||
            `AI reply request failed (${response.status}). Please try again.`
        );
      }

      setDraft(result.reply);
      setShowAiSuggestions(true);

      if (result.shouldEscalate) {
        notify(
          result.escalationReason
            ? `AI recommends human review: ${result.escalationReason}`
            : "AI recommends handing this conversation to a human."
        );
      } else {
        notify(result.note || "Real AI reply generated and saved.");
      }
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Unable to generate an AI reply. Please try again."
      );
    } finally {
      setAiLoading(false);
    }
  }

  function copyMessage(text: string) {
    navigator.clipboard
      .writeText(text)
      .then(() => notify("Copied to clipboard"))
      .catch(() => notify("Unable to copy message"));
  }

  /* -------------------------------------------------------
     RENDER
  ------------------------------------------------------- */

  if (inboxLoading && conversations.length === 0) {
    return <div className="sr-inbox-loading" style={{ minHeight: "60vh", display: "grid", placeItems: "center", padding: 24, color: "#64748b" }}>Loading your Supabase inbox…</div>;
  }

  if (inboxError && conversations.length === 0) {
    return <div className="sr-inbox-load-error" style={{ minHeight: "60vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center", color: "#64748b" }}><div><p style={{ marginBottom: 12 }}>Could not load inbox: {inboxError}</p><button onClick={() => void refreshInbox()} style={{ padding: "10px 16px", borderRadius: 8, border: "1px solid #cbd5e1", cursor: "pointer" }}>Retry</button></div></div>;
  }

  if (!inboxLoading && !inboxError && conversations.length === 0) {
    return <div className="sr-inbox-empty" style={{ minHeight: "60vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center", color: "#64748b" }}><div><h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Your inbox is empty</h2><p>Connect a messaging channel or wait for your first customer conversation.</p><button onClick={() => void refreshInbox()} style={{ marginTop: 16, padding: "10px 16px", borderRadius: 8, border: "1px solid #cbd5e1", cursor: "pointer" }}>Refresh inbox</button></div></div>;
  }

  return (
    <div className="sr-inbox">
      {/* Toast */}
      {toast && <div className="sr-toast">{toast}</div>}

      {/* Inbox header */}
      <div className="sr-inbox-header">
        <div>
          <div className="sr-page-eyebrow">CUSTOMER SUPPORT</div>
          <h1>Inbox</h1>
          <p>Manage conversations and let AI handle the busywork.</p>
        </div>

        <div className="sr-inbox-header-actions">
          <div className="sr-live-indicator">
            <span />
            All systems operational
          </div>

          <button
            className="sr-primary-btn"
            onClick={() => notify("New conversation feature coming soon")}
          >
            <Plus size={17} />
            <span>New conversation</span>
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="sr-inbox-stats">
        <div className="sr-inbox-stat">
          <div className="sr-stat-icon sr-stat-purple">
            <MessageSquare size={18} />
          </div>
          <div>
            <span className="sr-stat-label">Total conversations</span>
            <strong>{conversations.length}</strong>
          </div>
          <span className="sr-stat-change">+12.8%</span>
        </div>

        <div className="sr-inbox-stat">
          <div className="sr-stat-icon sr-stat-orange">
            <Clock size={18} />
          </div>
          <div>
            <span className="sr-stat-label">Waiting for reply</span>
            <strong>
              {conversations.filter((c) => c.status === "pending").length +
                conversations.filter((c) => c.status === "open").length}
            </strong>
          </div>
          <span className="sr-stat-subtle">Needs attention</span>
        </div>

        <div className="sr-inbox-stat">
          <div className="sr-stat-icon sr-stat-green">
            <Bot size={18} />
          </div>
          <div>
            <span className="sr-stat-label">AI handled today</span>
            <strong>84%</strong>
          </div>
          <span className="sr-stat-change">+6.4%</span>
        </div>

        <div className="sr-inbox-stat">
          <div className="sr-stat-icon sr-stat-blue">
            <TrendingUp size={18} />
          </div>
          <div>
            <span className="sr-stat-label">Avg. response time</span>
            <strong>28s</strong>
          </div>
          <span className="sr-stat-change">-18.2%</span>
        </div>
      </div>

      {/* Main inbox workspace */}
      <div className="sr-inbox-workspace">
        {/* Conversation list */}
        <aside
          className={`sr-conversation-list ${
            showMobileChat ? "sr-mobile-hidden" : ""
          }`}
        >
          <div className="sr-conversation-list-header">
            <div className="sr-conversation-list-title">
              <h2>Conversations</h2>
              <span>{filteredConversations.length}</span>
            </div>

            <button
              className="sr-icon-button"
              aria-label="More conversation options"
              onClick={() => notify("Conversation options")}
            >
              <MoreHorizontal size={19} />
            </button>
          </div>

          {/* Search */}
          <div className="sr-inbox-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search conversations..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            {search && (
              <button onClick={() => setSearch("")} aria-label="Clear search">
                <X size={14} />
              </button>
            )}

            {!search && <kbd>⌘ K</kbd>}
          </div>

          {/* Filters */}
          <div className="sr-inbox-filters">
            {[
              { id: "all", label: "All" },
              { id: "open", label: "Open" },
              { id: "pending", label: "Pending" },
              { id: "unread", label: "Unread" },
            ].map((item) => (
              <button
                key={item.id}
                className={filter === item.id ? "active" : ""}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Channels */}
          <div className="sr-channel-filter">
            <span>CHANNELS</span>
            <div className="sr-channel-icons">
              {Object.entries(channelDetails).map(([key, channel]) => {
                const Icon = channel.icon;

                return (
                  <button
                    key={key}
                    title={channel.label}
                    onClick={() => notify(`${channel.label} filter coming soon`)}
                  >
                    <Icon size={15} style={{ color: channel.color }} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* List */}
          <div className="sr-conversation-items">
            {filteredConversations.map((conversation) => {
              const ChannelIcon = channelDetails[conversation.channel].icon;

              return (
                <button
                  key={conversation.id}
                  className={`sr-conversation-item ${
                    selectedId === conversation.id ? "selected" : ""
                  }`}
                  onClick={() => selectConversation(conversation.id)}
                >
                  <div className="sr-conversation-avatar-wrap">
                    <div
                      className="sr-avatar"
                      style={{ background: conversation.color }}
                    >
                      {conversation.avatar}
                    </div>

                    <span
                      className="sr-channel-badge"
                      style={{
                        background: channelDetails[conversation.channel].color,
                      }}
                    >
                      <ChannelIcon size={10} />
                    </span>
                  </div>

                  <div className="sr-conversation-content">
                    <div className="sr-conversation-topline">
                      <strong>{conversation.name}</strong>
                      <span>{conversation.time}</span>
                    </div>

                    <div className="sr-conversation-subject">
                      {conversation.subject}
                    </div>

                    <div className="sr-conversation-preview">
                      {conversation.lastMessage}
                    </div>

                    <div className="sr-conversation-bottomline">
                      <span
                        className={`sr-status-dot sr-status-${conversation.status}`}
                      />

                      <span className="sr-conversation-status">
                        {conversation.status}
                      </span>

                      {conversation.unread > 0 && (
                        <span className="sr-unread-count">
                          {conversation.unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}

            {filteredConversations.length === 0 && (
              <div className="sr-empty-conversations">
                <Search size={25} />
                <strong>No conversations found</strong>
                <span>Try another search or filter.</span>
              </div>
            )}
          </div>

          <div className="sr-inbox-list-footer">
            <span>
              <span className="sr-footer-online-dot" />
              Your inbox is up to date
            </span>

            <button
              onClick={() => notify("Inbox refreshed")}
              aria-label="Refresh inbox"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </aside>

        {/* Chat panel */}
        <section
          className={`sr-chat-panel ${
            !showMobileChat ? "sr-mobile-hidden" : ""
          }`}
        >
          {selectedConversation ? (
            <>
              {/* Chat header */}
              <div className="sr-chat-header">
                <button
                  className="sr-mobile-back"
                  onClick={() => setShowMobileChat(false)}
                  aria-label="Back to conversations"
                >
                  <ArrowLeft size={19} />
                </button>

                <div
                  className="sr-avatar sr-chat-avatar"
                  style={{ background: selectedConversation.color }}
                >
                  {selectedConversation.avatar}
                </div>

                <div className="sr-chat-contact">
                  <div className="sr-chat-contact-name">
                    <strong>{selectedConversation.name}</strong>

                    <span
                      className={`sr-status-dot sr-status-${selectedConversation.status}`}
                    />
                  </div>

                  <div className="sr-chat-contact-info">
                    <span>{selectedConversation.email}</span>
                    <span className="sr-chat-divider">·</span>
                    <span>{channelDetails[selectedConversation.channel].label}</span>
                  </div>
                </div>

                <div className="sr-chat-header-actions">
                  <button
                    className="sr-icon-button"
                    title="Call customer"
                    onClick={() => notify("Calling feature coming soon")}
                  >
                    <Phone size={18} />
                  </button>

                  <button
                    className="sr-icon-button"
                    title="Video call"
                    onClick={() => notify("Video calls coming soon")}
                  >
                    <Video size={18} />
                  </button>

                  <div className="sr-header-separator" />

                  <button
                    className="sr-icon-button"
                    title="Toggle customer details"
                    onClick={() => setShowCustomerPanel(!showCustomerPanel)}
                  >
                    {showCustomerPanel ? (
                      <PanelRightClose size={18} />
                    ) : (
                      <PanelRightOpen size={18} />
                    )}
                  </button>

                  <div className="sr-more-wrap">
                    <button
                      className="sr-icon-button"
                      onClick={() => setMoreMenu(!moreMenu)}
                      aria-label="More actions"
                    >
                      <MoreHorizontal size={19} />
                    </button>

                    {moreMenu && (
                      <div className="sr-more-menu">
                        <button
                          onClick={() => {
                            copyMessage(selectedConversation.email);
                            setMoreMenu(false);
                          }}
                        >
                          <Copy size={15} />
                          Copy email
                        </button>

                        <button
                          onClick={() => {
                            resolveConversation();
                            setMoreMenu(false);
                          }}
                        >
                          <CircleCheck size={15} />
                          Resolve conversation
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Conversation info bar */}
              <div className="sr-chat-info-bar">
                <div>
                  <Tag size={14} />
                  <span>{selectedConversation.subject}</span>
                </div>

                <div>
                  <span
                    className={`sr-chat-status-pill sr-pill-${selectedConversation.status}`}
                  >
                    {selectedConversation.status}
                  </span>
                </div>
              </div>

              {/* Messages */}
              <div className="sr-chat-messages">
                {historyLoading && (
                  <div style={{ padding: "8px 14px", fontSize: 12, color: "#64748b", textAlign: "center" }}>
                    Loading conversation history…
                  </div>
                )}
                <div className="sr-chat-date-divider">
                  <span>Today</span>
                </div>

                {selectedConversation.messages.map((message) => {
                  const isCustomer = message.sender === "customer";

                  return (
                    <div
                      key={message.id}
                      className={`sr-message-row ${
                        isCustomer ? "sr-message-customer" : "sr-message-agent"
                      }`}
                    >
                      {isCustomer && (
                        <div
                          className="sr-avatar sr-message-avatar"
                          style={{ background: selectedConversation.color }}
                        >
                          {selectedConversation.avatar}
                        </div>
                      )}

                      <div className="sr-message-stack">
                        <div
                          className={`sr-message-bubble ${
                            isCustomer
                              ? "sr-bubble-customer"
                              : "sr-bubble-agent"
                          }`}
                        >
                          {message.text}
                        </div>

                        <div className="sr-message-meta">
                          <span>{message.time}</span>

                          {!isCustomer && (
                            <span className="sr-message-check">
                              {message.status === "read" ? (
                                <CheckCheck size={14} />
                              ) : (
                                <Check size={14} />
                              )}
                            </span>
                          )}

                          <button
                            className="sr-message-copy"
                            onClick={() => copyMessage(message.text)}
                            title="Copy message"
                          >
                            <Copy size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div ref={messagesEndRef} />
              </div>

              {/* AI suggestion */}
              {aiEnabled && showAiSuggestions && (
                <div className="sr-ai-suggestion">
                  <div className="sr-ai-suggestion-header">
                    <div className="sr-ai-suggestion-title">
                      <div className="sr-ai-icon">
                        <Sparkles size={15} />
                      </div>

                      <strong>AI reply assistant</strong>

                      <span className="sr-ai-generated-badge">Suggested</span>
                    </div>

                    <button
                      className="sr-icon-button sr-ai-close"
                      onClick={() => setShowAiSuggestions(false)}
                      aria-label="Close AI suggestion"
                    >
                      <X size={15} />
                    </button>
                  </div>

                  <div className="sr-ai-suggestion-body">
                    {draft ||
                      "Generate a personalized response based on the customer's conversation and your brand voice."}
                  </div>

                  <div className="sr-ai-suggestion-actions">
                    <button
                      className="sr-ai-regenerate"
                      onClick={generateAiReply}
                      disabled={aiLoading}
                    >
                      <RefreshCw
                        size={14}
                        className={aiLoading ? "sr-spin" : ""}
                      />
                      Regenerate
                    </button>

                    <div className="sr-ai-feedback">
                      <button
                        title="Good suggestion"
                        onClick={() => notify("Thanks for your feedback")}
                      >
                        <ThumbsUp size={14} />
                      </button>

                      <button
                        title="Bad suggestion"
                        onClick={() => notify("Feedback recorded")}
                      >
                        <ThumbsDown size={14} />
                      </button>
                    </div>

                    <button
                      className="sr-ai-use-btn"
                      onClick={() => {
                        if (!draft) generateAiReply();
                        else notify("Suggestion is ready in the composer");
                      }}
                    >
                      <Edit3 size={14} />
                      Use reply
                    </button>
                  </div>
                </div>
              )}

              {/* Composer */}
              <div className="sr-message-composer">
                <div className="sr-composer-toolbar">
                  <div className="sr-composer-tools">
                    <button
                      title="Attach file"
                      onClick={() => notify("Attachments coming soon")}
                    >
                      <Paperclip size={17} />
                    </button>

                    <button
                      title="Emoji"
                      onClick={() => setDraft((previous) => previous + " 😊")}
                    >
                      <Smile size={17} />
                    </button>

                    <button
                      title="Templates"
                      onClick={() =>
                        setDraft(
                          "Thanks for reaching out! We're happy to help. 😊"
                        )
                      }
                    >
                      <ShoppingBag size={16} />
                    </button>

                    <div className="sr-toolbar-divider" />

                    <button
                      className={`sr-ai-toolbar-toggle ${
                        aiEnabled ? "enabled" : ""
                      }`}
                      onClick={() => setAiEnabled(!aiEnabled)}
                    >
                      <Sparkles size={14} />
                      AI assist
                      <span className="sr-ai-toggle-dot" />
                    </button>
                  </div>

                  <span className="sr-composer-channel">
                    Reply via {channelDetails[selectedConversation.channel].label}
                  </span>
                </div>

                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Write a reply or ask AI to draft one..."
                  rows={3}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      sendMessage();
                    }
                  }}
                />

                <div className="sr-composer-bottom">
                  <div className="sr-composer-hint">
                    <span>
                      <kbd>↵</kbd> Send
                    </span>
                    <span>
                      <kbd>⇧ ↵</kbd> New line
                    </span>
                  </div>

                  <div className="sr-composer-send-actions">
                    {aiEnabled && (
                      <button
                        className="sr-generate-btn"
                        onClick={generateAiReply}
                        disabled={aiLoading}
                      >
                        <Sparkles
                          size={15}
                          className={aiLoading ? "sr-spin" : ""}
                        />
                        {aiLoading ? "Generating..." : "Generate reply"}
                      </button>
                    )}

                    <button
                      className="sr-send-btn"
                      onClick={sendMessage}
                      disabled={!draft.trim()}
                    >
                      Send
                      <Send size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="sr-empty-chat">
              <MessageSquare size={35} />
              <h3>Select a conversation</h3>
              <p>Choose a customer from the inbox to view their messages.</p>
            </div>
          )}
        </section>

        {/* Customer details sidebar */}
        {selectedConversation && showCustomerPanel && (
          <aside className="sr-customer-panel">
            <div className="sr-customer-panel-header">
              <h3>Customer details</h3>

              <button
                className="sr-icon-button"
                onClick={() => setShowCustomerPanel(false)}
                aria-label="Close customer details"
              >
                <X size={17} />
              </button>
            </div>

            <div className="sr-customer-profile">
              <div
                className="sr-avatar sr-customer-large-avatar"
                style={{ background: selectedConversation.color }}
              >
                {selectedConversation.avatar}
              </div>

              <h3>{selectedConversation.name}</h3>
              <span>{selectedConversation.email}</span>

              <div className="sr-customer-actions">
                <button
                  onClick={() => copyMessage(selectedConversation.email)}
                  title="Copy email"
                >
                  <Mail size={16} />
                </button>

                <button
                  onClick={() => notify("Customer profile coming soon")}
                  title="View profile"
                >
                  <User size={16} />
                </button>

                <button
                  onClick={() => notify("Schedule feature coming soon")}
                  title="Schedule"
                >
                  <CalendarDays size={16} />
                </button>
              </div>
            </div>

            <div className="sr-customer-section">
              <div className="sr-customer-section-title">
                <span>Customer overview</span>
                <ChevronDown size={15} />
              </div>

              <div className="sr-customer-detail">
                <span>Location</span>
                <strong>{selectedConversation.location}</strong>
              </div>

              <div className="sr-customer-detail">
                <span>Customer since</span>
                <strong>{selectedConversation.customerSince}</strong>
              </div>

              <div className="sr-customer-detail">
                <span>Total orders</span>
                <strong>{selectedConversation.orders}</strong>
              </div>

              <div className="sr-customer-detail">
                <span>Total spent</span>
                <strong>{selectedConversation.spent}</strong>
              </div>
            </div>

            <div className="sr-customer-section">
              <div className="sr-customer-section-title">
                <span>Tags</span>
                <button
                  onClick={() => notify("Tag management coming soon")}
                  aria-label="Add tag"
                >
                  <Plus size={15} />
                </button>
              </div>

              <div className="sr-customer-tags">
                {selectedConversation.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </div>

            <div className="sr-customer-section">
              <div className="sr-customer-section-title">
                <span>AI insights</span>
                <Sparkles size={15} />
              </div>

              <div className="sr-ai-insight-card">
                <div className="sr-ai-insight-heading">
                  <span
                    className={`sr-sentiment-dot sr-sentiment-${selectedConversation.sentiment}`}
                  />
                  <strong>
                    {selectedConversation.sentiment === "positive"
                      ? "Positive sentiment"
                      : selectedConversation.sentiment === "negative"
                      ? "Needs attention"
                      : "Neutral sentiment"}
                  </strong>
                </div>

                <p>
                  {selectedConversation.sentiment === "positive"
                    ? "Customer seems happy with the interaction. Maintain the friendly tone."
                    : selectedConversation.sentiment === "negative"
                    ? "Customer may be frustrated. Prioritize empathy and a clear resolution."
                    : "Customer is seeking information. Be clear, helpful, and concise."}
                </p>
              </div>
            </div>

            <div className="sr-customer-section">
              <div className="sr-customer-section-title">
                <span>Conversation actions</span>
              </div>

              {selectedConversation.status === "resolved" ? (
                <button
                  className="sr-reopen-conversation"
                  onClick={reopenConversation}
                >
                  <RefreshCw size={15} />
                  Reopen conversation
                </button>
              ) : (
                <button
                  className="sr-resolve-conversation"
                  onClick={resolveConversation}
                >
                  <CircleCheck size={16} />
                  Resolve conversation
                </button>
              )}
            </div>

            <div className="sr-customer-security">
              <ShieldCheck size={15} />
              Customer data protected
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}