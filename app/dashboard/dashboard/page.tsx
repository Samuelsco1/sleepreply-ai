"use client";

import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Clock,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Settings2,
  Sparkles,
  Users,
  Zap,
  Mail,
  Camera,
  MessageSquare,
  ChevronRight,
  TrendingUp,
  CalendarDays,
  CircleHelp,
} from "lucide-react";

const stats = [
  {
    title: "Total Conversations",
    value: "12,846",
    change: "+18.6%",
    positive: true,
    description: "Compared to last month",
    icon: MessageCircle,
    color: "blue",
  },
  {
    title: "AI Replies Sent",
    value: "9,284",
    change: "+24.3%",
    positive: true,
    description: "Compared to last month",
    icon: Bot,
    color: "purple",
  },
  {
    title: "Leads Generated",
    value: "1,482",
    change: "+12.8%",
    positive: true,
    description: "Compared to last month",
    icon: Users,
    color: "green",
  },
  {
    title: "Response Time",
    value: "1.4 sec",
    change: "-32.5%",
    positive: true,
    description: "Faster than last month",
    icon: Clock,
    color: "orange",
  },
];

const conversations = [
  {
    name: "Michael Anderson",
    initials: "MA",
    channel: "WhatsApp",
    message: "I'm interested in your premium package. Can you tell me more?",
    time: "2 min ago",
    status: "AI Replied",
    color: "green",
  },
  {
    name: "Sarah Johnson",
    initials: "SJ",
    channel: "Instagram",
    message: "Do you offer discounts for first-time customers?",
    time: "8 min ago",
    status: "AI Replied",
    color: "pink",
  },
  {
    name: "David Wilson",
    initials: "DW",
    channel: "Messenger",
    message: "I would like to schedule a consultation for tomorrow.",
    time: "15 min ago",
    status: "Needs Review",
    color: "blue",
  },
  {
    name: "Emily Thompson",
    initials: "ET",
    channel: "WhatsApp",
    message: "Thank you! That sounds perfect. How do I get started?",
    time: "23 min ago",
    status: "AI Replied",
    color: "green",
  },
];

const activities = [
  {
    title: "AI closed a sales conversation",
    description: "Michael Anderson purchased Premium Plan",
    time: "2 minutes ago",
    icon: CheckCircle2,
    color: "green",
  },
  {
    title: "New lead captured",
    description: "Sarah Johnson added to your leads",
    time: "8 minutes ago",
    icon: Users,
    color: "blue",
  },
  {
    title: "AI assistant handled 25 messages",
    description: "WhatsApp automation is running smoothly",
    time: "18 minutes ago",
    icon: Zap,
    color: "purple",
  },
  {
    title: "New channel connected",
    description: "Instagram messaging successfully connected",
    time: "1 hour ago",
    icon: Camera,
    color: "pink",
  },
];

const channels = [
  {
    name: "WhatsApp",
    messages: "5,482",
    percentage: 58,
    color: "#22c55e",
    icon: MessageCircle,
  },
  {
    name: "Instagram",
    messages: "2,184",
    percentage: 24,
    color: "#e879f9",
    icon: Camera,
  },
  {
    name: "Messenger",
    messages: "1,126",
    percentage: 12,
    color: "#3b82f6",
    icon: MessageSquare,
  },
  {
    name: "Email",
    messages: "492",
    percentage: 6,
    color: "#f59e0b",
    icon: Mail,
  },
];

export default function DashboardPage() {
  return (
    <div className="sr-dashboard">
      <style jsx global>{`
        .sr-dashboard {
          --sr-bg: #f7f8fc;
          --sr-card: #ffffff;
          --sr-text: #171923;
          --sr-muted: #777b8b;
          --sr-border: #eceef4;
          --sr-primary: #6755e8;
          min-height: 100vh;
          background: var(--sr-bg);
          color: var(--sr-text);
          padding: 30px;
          font-family: Inter, Arial, sans-serif;
        }

        .sr-dashboard * {
          box-sizing: border-box;
        }

        .sr-dashboard button,
        .sr-dashboard a {
          font: inherit;
        }

        .sr-dashboard a {
          text-decoration: none;
          color: inherit;
        }

        .sr-dashboard-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 30px;
        }

        .sr-dashboard-title {
          font-size: 28px;
          font-weight: 750;
          letter-spacing: -1px;
          margin: 0;
        }

        .sr-dashboard-subtitle {
          color: var(--sr-muted);
          margin: 8px 0 0;
          font-size: 14px;
        }

        .sr-header-actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .sr-date-button {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 12px 15px;
          background: white;
          border: 1px solid var(--sr-border);
          border-radius: 10px;
          color: #4d5060;
          font-size: 13px;
        }

        .sr-primary-button {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--sr-primary);
          color: white !important;
          padding: 12px 17px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 650;
          border: none;
          cursor: pointer;
          transition: 0.2s;
        }

        .sr-primary-button:hover {
          background: #5543d3;
          transform: translateY(-1px);
        }

        .sr-ai-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          background: linear-gradient(115deg, #6755e8, #8874f4);
          padding: 25px 28px;
          border-radius: 17px;
          color: white;
          margin-bottom: 26px;
          box-shadow: 0 8px 25px rgba(103, 85, 232, 0.13);
        }

        .sr-ai-banner-left {
          display: flex;
          align-items: center;
          gap: 17px;
        }

        .sr-ai-banner-icon {
          width: 54px;
          height: 54px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(255, 255, 255, 0.17);
          border-radius: 15px;
          flex-shrink: 0;
        }

        .sr-ai-banner h2 {
          font-size: 17px;
          font-weight: 700;
          margin: 0 0 7px;
        }

        .sr-ai-banner p {
          margin: 0;
          color: rgba(255, 255, 255, 0.8);
          font-size: 13px;
        }

        .sr-ai-status {
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(255, 255, 255, 0.16);
          padding: 10px 14px;
          border-radius: 30px;
          font-size: 12px;
          white-space: nowrap;
        }

        .sr-status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #72f5b2;
          box-shadow: 0 0 8px rgba(114, 245, 178, 0.5);
        }

        .sr-stat-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 20px;
          margin-bottom: 26px;
        }

        .sr-stat-card {
          background: var(--sr-card);
          border: 1px solid var(--sr-border);
          border-radius: 15px;
          padding: 22px;
          transition: 0.2s;
        }

        .sr-stat-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 25px rgba(20, 20, 40, 0.04);
        }

        .sr-stat-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 21px;
        }

        .sr-stat-icon {
          width: 43px;
          height: 43px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 12px;
        }

        .sr-icon-blue {
          background: #edf3ff;
          color: #5082f0;
        }

        .sr-icon-purple {
          background: #f0edff;
          color: #765ce7;
        }

        .sr-icon-green {
          background: #e8f9f0;
          color: #24a66a;
        }

        .sr-icon-orange {
          background: #fff2e6;
          color: #e58c3e;
        }

        .sr-stat-menu {
          color: #a4a7b4;
        }

        .sr-stat-title {
          font-size: 13px;
          color: var(--sr-muted);
          margin-bottom: 9px;
        }

        .sr-stat-value {
          font-size: 29px;
          font-weight: 750;
          letter-spacing: -1px;
          margin-bottom: 13px;
        }

        .sr-stat-bottom {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 7px;
          font-size: 11px;
          color: var(--sr-muted);
        }

        .sr-stat-change {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          background: #e9f9f0;
          color: #1b9a5d;
          border-radius: 5px;
          padding: 5px 6px;
          font-weight: 700;
        }

        .sr-dashboard-main-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.65fr) minmax(280px, 1fr);
          gap: 25px;
          margin-bottom: 25px;
        }

        .sr-panel {
          background: white;
          border: 1px solid var(--sr-border);
          border-radius: 16px;
          padding: 24px;
          min-width: 0;
        }

        .sr-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 24px;
        }

        .sr-panel-title {
          font-size: 16px;
          font-weight: 750;
          margin: 0;
        }

        .sr-panel-description {
          color: var(--sr-muted);
          font-size: 12px;
          margin: 7px 0 0;
        }

        .sr-view-all {
          color: var(--sr-primary) !important;
          font-size: 12px;
          font-weight: 650;
          display: flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
        }

        .sr-conversation-list {
          display: flex;
          flex-direction: column;
        }

        .sr-conversation {
          display: flex;
          align-items: flex-start;
          gap: 13px;
          padding: 17px 0;
          border-bottom: 1px solid #f0f1f5;
        }

        .sr-conversation:first-child {
          padding-top: 0;
        }

        .sr-conversation:last-child {
          border-bottom: none;
          padding-bottom: 0;
        }

        .sr-avatar {
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          border-radius: 13px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 700;
        }

        .sr-avatar-green {
          background: #e7f8ef;
          color: #219b5c;
        }

        .sr-avatar-pink {
          background: #fce9f5;
          color: #c24b9a;
        }

        .sr-avatar-blue {
          background: #eaf0ff;
          color: #5274d9;
        }

        .sr-conversation-content {
          flex: 1;
          min-width: 0;
        }

        .sr-conversation-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 6px;
        }

        .sr-conversation-name {
          font-size: 13px;
          font-weight: 700;
        }

        .sr-conversation-time {
          font-size: 10px;
          color: #999cac;
          white-space: nowrap;
        }

        .sr-conversation-message {
          font-size: 12px;
          color: #777b8b;
          line-height: 1.6;
          margin: 0 0 9px;
        }

        .sr-conversation-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .sr-channel-label {
          font-size: 10px;
          color: #85899a;
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .sr-conversation-status {
          padding: 5px 8px;
          border-radius: 5px;
          font-size: 10px;
          font-weight: 650;
        }

        .sr-status-replied {
          color: #209b60;
          background: #e8f8ef;
        }

        .sr-status-review {
          color: #b47a20;
          background: #fff5df;
        }

        .sr-activity-list {
          display: flex;
          flex-direction: column;
        }

        .sr-activity-item {
          display: flex;
          gap: 13px;
          position: relative;
          padding-bottom: 24px;
        }

        .sr-activity-item:last-child {
          padding-bottom: 0;
        }

        .sr-activity-item:not(:last-child)::after {
          content: "";
          position: absolute;
          width: 1px;
          background: #e8eaf1;
          top: 38px;
          bottom: 0;
          left: 18px;
        }

        .sr-activity-icon {
          width: 37px;
          height: 37px;
          border-radius: 11px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          z-index: 1;
        }

        .sr-activity-green {
          background: #e7f8ef;
          color: #209b60;
        }

        .sr-activity-blue {
          background: #eaf0ff;
          color: #5274d9;
        }

        .sr-activity-purple {
          background: #f0edff;
          color: #765ce7;
        }

        .sr-activity-pink {
          background: #fce9f5;
          color: #c24b9a;
        }

        .sr-activity-content {
          min-width: 0;
          padding-top: 2px;
        }

        .sr-activity-title {
          font-size: 12px;
          font-weight: 700;
          margin: 0 0 6px;
        }

        .sr-activity-description {
          font-size: 11px;
          color: var(--sr-muted);
          line-height: 1.5;
          margin: 0 0 7px;
        }

        .sr-activity-time {
          font-size: 10px;
          color: #a0a3b0;
        }

        .sr-dashboard-bottom-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          gap: 25px;
        }

        .sr-channel-list {
          display: flex;
          flex-direction: column;
          gap: 21px;
        }

        .sr-channel-item {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .sr-channel-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 12px;
        }

        .sr-channel-name {
          display: flex;
          align-items: center;
          gap: 9px;
          font-weight: 650;
        }

        .sr-channel-value {
          color: var(--sr-muted);
        }

        .sr-progress-track {
          height: 7px;
          background: #f0f1f5;
          border-radius: 20px;
          overflow: hidden;
        }

        .sr-progress-fill {
          height: 100%;
          border-radius: 20px;
        }

        .sr-quick-actions {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 13px;
        }

        .sr-quick-action {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 17px;
          border: 1px solid var(--sr-border);
          border-radius: 12px;
          transition: 0.2s;
        }

        .sr-quick-action:hover {
          border-color: #c9c0ff;
          background: #faf9ff;
          transform: translateY(-2px);
        }

        .sr-quick-icon {
          width: 40px;
          height: 40px;
          border-radius: 11px;
          background: #f0edff;
          color: #765ce7;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .sr-quick-action h4 {
          font-size: 12px;
          margin: 0 0 5px;
          font-weight: 700;
        }

        .sr-quick-action p {
          font-size: 10px;
          color: var(--sr-muted);
          margin: 0;
          line-height: 1.5;
        }

        .sr-quick-arrow {
          color: #a3a5b2;
          margin-left: auto;
          flex-shrink: 0;
        }

        .sr-dashboard-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          color: #999cac;
          font-size: 11px;
          padding: 25px 0 5px;
        }

        .sr-footer-help {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #777b8b !important;
        }

        @media (max-width: 1200px) {
          .sr-dashboard {
            padding: 24px;
          }

          .sr-stat-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .sr-dashboard-main-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 760px) {
          .sr-dashboard {
            padding: 18px 14px;
          }

          .sr-dashboard-header {
            align-items: flex-start;
            flex-direction: column;
            margin-bottom: 22px;
          }

          .sr-dashboard-title {
            font-size: 25px;
          }

          .sr-header-actions {
            width: 100%;
          }

          .sr-date-button {
            flex: 1;
            justify-content: center;
          }

          .sr-primary-button {
            justify-content: center;
          }

          .sr-ai-banner {
            align-items: flex-start;
            flex-direction: column;
            padding: 21px;
          }

          .sr-ai-banner-left {
            align-items: flex-start;
          }

          .sr-ai-banner h2 {
            font-size: 15px;
          }

          .sr-ai-banner p {
            font-size: 12px;
            line-height: 1.6;
          }

          .sr-stat-grid {
            gap: 12px;
          }

          .sr-stat-card {
            padding: 16px;
          }

          .sr-stat-value {
            font-size: 25px;
          }

          .sr-stat-title {
            font-size: 11px;
          }

          .sr-stat-bottom {
            font-size: 10px;
          }

          .sr-panel {
            padding: 19px 15px;
          }

          .sr-dashboard-bottom-grid {
            grid-template-columns: 1fr;
          }

          .sr-conversation {
            gap: 10px;
          }

          .sr-avatar {
            width: 37px;
            height: 37px;
          }

          .sr-conversation-name {
            font-size: 12px;
          }

          .sr-conversation-message {
            font-size: 11px;
          }

          .sr-conversation-time {
            font-size: 9px;
          }

          .sr-quick-actions {
            grid-template-columns: 1fr;
          }

          .sr-dashboard-footer {
            flex-direction: column;
            align-items: flex-start;
          }
        }

        @media (max-width: 380px) {
          .sr-stat-grid {
            grid-template-columns: 1fr;
          }

          .sr-header-actions {
            flex-direction: column;
            align-items: stretch;
          }

          .sr-ai-banner-left {
            flex-direction: column;
          }
        }
      `}</style>

      <header className="sr-dashboard-header">
        <div>
          <h1 className="sr-dashboard-title">Dashboard</h1>
          <p className="sr-dashboard-subtitle">
            Welcome back! Here&apos;s what&apos;s happening with your AI assistant.
          </p>
        </div>

        <div className="sr-header-actions">
          <button className="sr-date-button">
            <CalendarDays size={16} />
            <span>Last 30 Days</span>
          </button>

          <Link href="/dashboard/ai-agent" className="sr-primary-button">
            <Plus size={16} />
            Create Automation
          </Link>
        </div>
      </header>

      <section className="sr-ai-banner">
        <div className="sr-ai-banner-left">
          <div className="sr-ai-banner-icon">
            <Sparkles size={26} />
          </div>

          <div>
            <h2>Your AI assistant is working around the clock</h2>
            <p>
              Your AI has handled 9,284 conversations and generated 1,482 leads
              this month.
            </p>
          </div>
        </div>

        <div className="sr-ai-status">
          <span className="sr-status-dot" />
          AI Assistant Active
        </div>
      </section>

      <section className="sr-stat-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="sr-stat-card" key={stat.title}>
              <div className="sr-stat-top">
                <div className={`sr-stat-icon sr-icon-${stat.color}`}>
                  <Icon size={21} />
                </div>

                <MoreHorizontal size={20} className="sr-stat-menu" />
              </div>

              <div className="sr-stat-title">{stat.title}</div>

              <div className="sr-stat-value">{stat.value}</div>

              <div className="sr-stat-bottom">
                <span className="sr-stat-change">
                  {stat.positive ? (
                    <ArrowUpRight size={12} />
                  ) : (
                    <ArrowDownRight size={12} />
                  )}
                  {stat.change}
                </span>

                <span>{stat.description}</span>
              </div>
            </div>
          );
        })}
      </section>

      <section className="sr-dashboard-main-grid">
        <div className="sr-panel">
          <div className="sr-panel-header">
            <div>
              <h3 className="sr-panel-title">Recent Conversations</h3>
              <p className="sr-panel-description">
                Monitor conversations handled by your AI assistant
              </p>
            </div>

            <Link href="/dashboard/inbox" className="sr-view-all">
              View Inbox <ArrowRight size={14} />
            </Link>
          </div>

          <div className="sr-conversation-list">
            {conversations.map((conversation) => (
              <div className="sr-conversation" key={conversation.name}>
                <div className={`sr-avatar sr-avatar-${conversation.color}`}>
                  {conversation.initials}
                </div>

                <div className="sr-conversation-content">
                  <div className="sr-conversation-top">
                    <span className="sr-conversation-name">
                      {conversation.name}
                    </span>

                    <span className="sr-conversation-time">
                      {conversation.time}
                    </span>
                  </div>

                  <p className="sr-conversation-message">
                    {conversation.message}
                  </p>

                  <div className="sr-conversation-bottom">
                    <span className="sr-channel-label">
                      <MessageCircle size={12} />
                      {conversation.channel}
                    </span>

                    <span
                      className={`sr-conversation-status ${
                        conversation.status === "AI Replied"
                          ? "sr-status-replied"
                          : "sr-status-review"
                      }`}
                    >
                      {conversation.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="sr-panel">
          <div className="sr-panel-header">
            <div>
              <h3 className="sr-panel-title">Recent Activity</h3>
              <p className="sr-panel-description">
                Latest updates from your AI assistant
              </p>
            </div>

            <button
              style={{
                border: "none",
                background: "transparent",
                color: "#999cac",
                cursor: "pointer",
              }}
              aria-label="More activity options"
            >
              <MoreHorizontal size={20} />
            </button>
          </div>

          <div className="sr-activity-list">
            {activities.map((activity) => {
              const Icon = activity.icon;

              return (
                <div className="sr-activity-item" key={activity.title}>
                  <div className={`sr-activity-icon sr-activity-${activity.color}`}>
                    <Icon size={18} />
                  </div>

                  <div className="sr-activity-content">
                    <h4 className="sr-activity-title">{activity.title}</h4>

                    <p className="sr-activity-description">
                      {activity.description}
                    </p>

                    <span className="sr-activity-time">{activity.time}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="sr-dashboard-bottom-grid">
        <div className="sr-panel">
          <div className="sr-panel-header">
            <div>
              <h3 className="sr-panel-title">Channel Performance</h3>
              <p className="sr-panel-description">
                Conversations across your connected channels
              </p>
            </div>

            <Link href="/dashboard/integrations" className="sr-view-all">
              Channels <ArrowRight size={14} />
            </Link>
          </div>

          <div className="sr-channel-list">
            {channels.map((channel) => {
              const Icon = channel.icon;

              return (
                <div className="sr-channel-item" key={channel.name}>
                  <div className="sr-channel-top">
                    <div className="sr-channel-name">
                      <Icon size={16} style={{ color: channel.color }} />
                      {channel.name}
                    </div>

                    <span className="sr-channel-value">
                      {channel.messages} messages
                    </span>
                  </div>

                  <div className="sr-progress-track">
                    <div
                      className="sr-progress-fill"
                      style={{
                        width: `${channel.percentage}%`,
                        background: channel.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="sr-panel">
          <div className="sr-panel-header">
            <div>
              <h3 className="sr-panel-title">Quick Actions</h3>
              <p className="sr-panel-description">
                Manage and improve your AI assistant
              </p>
            </div>
          </div>

          <div className="sr-quick-actions">
            <Link href="/dashboard/ai-agent" className="sr-quick-action">
              <div className="sr-quick-icon">
                <Bot size={20} />
              </div>

              <div>
                <h4>AI Assistant</h4>
                <p>Configure your AI agent</p>
              </div>

              <ChevronRight size={16} className="sr-quick-arrow" />
            </Link>

            <Link href="/dashboard/integrations" className="sr-quick-action">
              <div className="sr-quick-icon">
                <Zap size={20} />
              </div>

              <div>
                <h4>Integrations</h4>
                <p>Connect your messaging apps</p>
              </div>

              <ChevronRight size={16} className="sr-quick-arrow" />
            </Link>

            <Link href="/dashboard/analytics" className="sr-quick-action">
              <div className="sr-quick-icon">
                <TrendingUp size={20} />
              </div>

              <div>
                <h4>Analytics</h4>
                <p>Explore performance insights</p>
              </div>

              <ChevronRight size={16} className="sr-quick-arrow" />
            </Link>

            <Link href="/dashboard/settings" className="sr-quick-action">
              <div className="sr-quick-icon">
                <Settings2 size={20} />
              </div>

              <div>
                <h4>Settings</h4>
                <p>Manage your preferences</p>
              </div>

              <ChevronRight size={16} className="sr-quick-arrow" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="sr-dashboard-footer">
        <span>
          © {new Date().getFullYear()} SleepReply AI. All rights reserved.
        </span>

        <Link href="/dashboard/help" className="sr-footer-help">
          <CircleHelp size={14} />
          Help & Support
        </Link>
      </footer>
    </div>
  );
}