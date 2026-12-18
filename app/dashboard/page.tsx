"use client";

import Link from "next/link";
import type React from "react";
import type { SVGProps } from "react";

function InlineIcon({ name, ...props }: SVGProps<SVGSVGElement> & { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    ArrowUpRight: <><path d="M7 17 17 7"/><path d="M8 7h9v9"/></>,
    ArrowDownRight: <><path d="M7 7 17 17"/><path d="M17 8v9H8"/></>,
    MessageSquare: <><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.8-4A8.5 8.5 0 1 1 21 11.5Z"/></>,
    Bot: <><rect x="4" y="7" width="16" height="13" rx="3"/><path d="M12 3v4M8 12h.01M16 12h.01M9 16h6"/></>,
    Users: <><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 7M18 14a5 5 0 0 1 3.5 5"/></>,
    Zap: <path d="m13 2-9 12h7l-1 8 10-13h-7z"/>,
    Clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    CheckCircle2: <><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/></>,
    AlertCircle: <><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></>,
    TrendingUp: <><path d="m3 17 6-6 4 4 7-8"/><path d="M14 7h6v6"/></>,
    Sparkles: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></>,
    ChevronRight: <path d="m9 18 6-6-6-6"/>,
    MoreHorizontal: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
    Instagram: <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></>,
    Mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    MessageCircle: <><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-4A8.5 8.5 0 1 1 21 11.5Z"/></>,
    Facebook: <><path d="M14 21v-8h3l.5-3H14V8c0-1 .4-1.5 1.6-1.5H18V4h-2.8C12.5 4 11 5.6 11 8v2H8v3h3v8"/></>,
    CalendarDays: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/></>,
    Activity: <><path d="M3 12h4l3-8 4 16 3-8h4"/></>,
    CircleDot: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/></>,
    Play: <path d="m8 5 11 7-11 7z"/>,
    Pause: <><path d="M8 5h3v14H8zM15 5h3v14h-3z"/></>,
    Settings2: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 2.9-.2-.1a1.7 1.7 0 0 0-1.8-.1 1.7 1.7 0 0 0-1 1.5V21h-3.4v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.1l-.2.1L7 16.6l.1-.1A1.7 1.7 0 0 0 7.4 15a1.7 1.7 0 0 0-1.3-1H6v-3h.1a1.7 1.7 0 0 0 1.3-1 1.7 1.7 0 0 0-.3-1.9L7 8l1.7-2.9.2.1a1.7 1.7 0 0 0 1.8.1 1.7 1.7 0 0 0 1-1.5V3h3.4v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.1l.2-.1L19 7.4l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.3 1h.1v3h-.1a1.7 1.7 0 0 0-1.3.6z"/></>,
  };
  return <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] ?? paths.Sparkles}</svg>;
}

const ArrowUpRight = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="ArrowUpRight" {...props} />;
const ArrowDownRight = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="ArrowDownRight" {...props} />;
const MessageSquare = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="MessageSquare" {...props} />;
const Bot = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="Bot" {...props} />;
const Users = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="Users" {...props} />;
const Zap = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="Zap" {...props} />;
const Clock = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="Clock" {...props} />;
const CheckCircle2 = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="CheckCircle2" {...props} />;
const AlertCircle = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="AlertCircle" {...props} />;
const TrendingUp = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="TrendingUp" {...props} />;
const Sparkles = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="Sparkles" {...props} />;
const ChevronRight = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="ChevronRight" {...props} />;
const MoreHorizontal = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="MoreHorizontal" {...props} />;
const Instagram = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="Instagram" {...props} />;
const Mail = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="Mail" {...props} />;
const MessageCircle = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="MessageCircle" {...props} />;
const Facebook = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="Facebook" {...props} />;
const CalendarDays = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="CalendarDays" {...props} />;
const Activity = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="Activity" {...props} />;
const CircleDot = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="CircleDot" {...props} />;
const Play = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="Play" {...props} />;
const Pause = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="Pause" {...props} />;
const Settings2 = (props: SVGProps<SVGSVGElement>) => <InlineIcon name="Settings2" {...props} />;


const stats = [
  {
    title: "Total conversations",
    value: "2,847",
    change: "+18.6%",
    positive: true,
    description: "vs. last month",
    icon: MessageSquare,
    color: "purple",
  },
  {
    title: "AI replies sent",
    value: "8,429",
    change: "+24.8%",
    positive: true,
    description: "vs. last month",
    icon: Bot,
    color: "blue",
  },
  {
    title: "Leads generated",
    value: "384",
    change: "+12.4%",
    positive: true,
    description: "vs. last month",
    icon: Users,
    color: "green",
  },
  {
    title: "Average response time",
    value: "8 sec",
    change: "-42.3%",
    positive: true,
    description: "faster than before",
    icon: Clock,
    color: "orange",
  },
];

const conversations = [
  {
    name: "Olivia Johnson",
    initials: "OJ",
    color: "pink",
    channel: "WhatsApp",
    channelIcon: MessageCircle,
    message: "Do you have the black one available in size M?",
    time: "2 min ago",
    status: "AI replied",
    statusColor: "green",
    intent: "Purchase intent",
    intentColor: "purple",
  },
  {
    name: "Michael Anderson",
    initials: "MA",
    color: "blue",
    channel: "Instagram",
    channelIcon: Instagram,
    message: "Can I get more details about your delivery options?",
    time: "8 min ago",
    status: "AI replied",
    statusColor: "green",
    intent: "Product inquiry",
    intentColor: "blue",
  },
  {
    name: "Sophia Williams",
    initials: "SW",
    color: "orange",
    channel: "Messenger",
    channelIcon: Facebook,
    message: "Thank you! I would like to go ahead with the order.",
    time: "15 min ago",
    status: "Needs attention",
    statusColor: "orange",
    intent: "Ready to buy",
    intentColor: "green",
  },
  {
    name: "James Wilson",
    initials: "JW",
    color: "green",
    channel: "Email",
    channelIcon: Mail,
    message: "I'm interested in your premium package.",
    time: "24 min ago",
    status: "AI replied",
    statusColor: "green",
    intent: "Sales inquiry",
    intentColor: "blue",
  },
];

const activities = [
  {
    icon: Bot,
    color: "purple",
    title: "AI handled a conversation",
    description: "Olivia Johnson · WhatsApp",
    time: "2 min ago",
  },
  {
    icon: CheckCircle2,
    color: "green",
    title: "Lead marked as qualified",
    description: "Michael Anderson · Instagram",
    time: "12 min ago",
  },
  {
    icon: Sparkles,
    color: "blue",
    title: "AI successfully answered a FAQ",
    description: "Sophia Williams · Messenger",
    time: "18 min ago",
  },
  {
    icon: Users,
    color: "orange",
    title: "New contact added",
    description: "James Wilson · Email",
    time: "32 min ago",
  },
];

const performance = [
  { day: "Mon", value: 42 },
  { day: "Tue", value: 65 },
  { day: "Wed", value: 55 },
  { day: "Thu", value: 78 },
  { day: "Fri", value: 68 },
  { day: "Sat", value: 92 },
  { day: "Sun", value: 84 },
];

export default function DashboardPage() {
  return (
    <div className="sr-overview">
      {/* Welcome Header */}
      <section className="sr-overview-heading">
        <div>
          <div className="sr-overview-greeting">
            <span className="sr-greeting-dot" />
            YOUR BUSINESS AT A GLANCE
          </div>

          <h1>
            Good morning, <span>Samuel</span> 👋
          </h1>

          <p>
            Here's what's happening with your AI assistant today.
          </p>
        </div>

        <div className="sr-overview-heading-actions">
          <button className="sr-overview-date">
            <CalendarDays size={17} />
            Last 7 days
          </button>

          <Link href="/dashboard/inbox" className="sr-overview-primary-button">
            <MessageSquare size={17} />
            Open inbox
          </Link>
        </div>
      </section>

      {/* AI Automation Banner */}
      <section className="sr-automation-banner">
        <div className="sr-automation-banner-glow" />

        <div className="sr-automation-banner-left">
          <div className="sr-automation-banner-icon">
            <Bot size={25} />
            <span className="sr-automation-icon-sparkle">
              <Sparkles size={11} />
            </span>
          </div>

          <div className="sr-automation-banner-copy">
            <div className="sr-automation-banner-title">
              <h2>Your AI assistant is ready</h2>

              <span className="sr-automation-status">
                <span />
                Active
              </span>
            </div>

            <p>
              Your AI is helping manage conversations and respond to customers.
              You can adjust its automation settings anytime.
            </p>

            <div className="sr-automation-banner-meta">
              <span>
                <Zap size={14} />
                AI powered
              </span>

              <span>
                <Clock size={14} />
                24/7 availability
              </span>

              <span>
                <CheckCircle2 size={14} />
                Brand trained
              </span>
            </div>
          </div>
        </div>

        <Link
          href="/dashboard/automation"
          className="sr-automation-banner-button"
        >
          Manage automation
          <ArrowUpRight size={16} />
        </Link>
      </section>

      {/* Stats */}
      <section className="sr-overview-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="sr-stat-card" key={stat.title}>
              <div className="sr-stat-card-top">
                <div className={`sr-stat-icon sr-stat-icon-${stat.color}`}>
                  <Icon size={20} />
                </div>

                <button
                  className="sr-stat-more"
                  aria-label={`More information about ${stat.title}`}
                >
                  <MoreHorizontal size={19} />
                </button>
              </div>

              <p className="sr-stat-title">{stat.title}</p>

              <div className="sr-stat-value-row">
                <h3>{stat.value}</h3>

                <span
                  className={`sr-stat-change ${
                    stat.positive ? "sr-stat-change-positive" : ""
                  }`}
                >
                  {stat.positive ? (
                    <ArrowUpRight size={14} />
                  ) : (
                    <ArrowDownRight size={14} />
                  )}

                  {stat.change}
                </span>
              </div>

              <p className="sr-stat-description">{stat.description}</p>
            </div>
          );
        })}
      </section>

      {/* Analytics + AI Performance */}
      <section className="sr-overview-middle">
        <div className="sr-overview-card sr-conversation-chart-card">
          <div className="sr-card-heading">
            <div>
              <h3>Conversation activity</h3>
              <p>Customer conversations handled over time</p>
            </div>

            <button className="sr-card-period">
              This week
              <ChevronRight size={15} />
            </button>
          </div>

          <div className="sr-chart-summary">
            <div>
              <h2>1,284</h2>
              <span className="sr-chart-summary-positive">
                <TrendingUp size={14} />
                18.6%
              </span>
            </div>

            <p>Conversations this week</p>
          </div>

          <div className="sr-chart">
            <div className="sr-chart-grid">
              <span>400</span>
              <span>300</span>
              <span>200</span>
              <span>100</span>
              <span>0</span>
            </div>

            <div className="sr-chart-bars">
              {performance.map((item, index) => (
                <div className="sr-chart-bar-column" key={item.day}>
                  <div className="sr-chart-bar-track">
                    <div
                      className={`sr-chart-bar ${
                        index === 5 ? "sr-chart-bar-highlight" : ""
                      }`}
                      style={{ height: `${item.value}%` }}
                    >
                      {index === 5 && (
                        <div className="sr-chart-tooltip">
                          368 conversations
                        </div>
                      )}
                    </div>
                  </div>

                  <span>{item.day}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="sr-chart-footer">
            <span>
              <span className="sr-chart-legend-dot" />
              Conversations handled
            </span>

            <span>Updated just now</span>
          </div>
        </div>

        {/* AI Performance */}
        <div className="sr-overview-card sr-ai-performance-card">
          <div className="sr-card-heading">
            <div>
              <h3>AI performance</h3>
              <p>Your assistant's performance</p>
            </div>

            <div className="sr-ai-performance-icon">
              <Sparkles size={18} />
            </div>
          </div>

          <div className="sr-ai-score">
            <div className="sr-ai-score-ring">
              <svg viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="49"
                  className="sr-ai-score-track"
                />

                <circle
                  cx="60"
                  cy="60"
                  r="49"
                  className="sr-ai-score-progress"
                  strokeDasharray="308"
                  strokeDashoffset="46"
                />
              </svg>

              <div className="sr-ai-score-center">
                <strong>85%</strong>
                <span>Efficiency</span>
              </div>
            </div>
          </div>

          <div className="sr-ai-performance-list">
            <div>
              <span className="sr-ai-performance-label">
                <span className="sr-ai-performance-dot sr-dot-purple" />
                Conversations automated
              </span>

              <strong>78%</strong>
            </div>

            <div>
              <span className="sr-ai-performance-label">
                <span className="sr-ai-performance-dot sr-dot-blue" />
                Customer satisfaction
              </span>

              <strong>94%</strong>
            </div>

            <div>
              <span className="sr-ai-performance-label">
                <span className="sr-ai-performance-dot sr-dot-green" />
                Successful responses
              </span>

              <strong>96%</strong>
            </div>
          </div>

          <Link
            href="/dashboard/analytics"
            className="sr-ai-performance-link"
          >
            View detailed analytics
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>

      {/* Recent Conversations */}
      <section className="sr-overview-card sr-recent-conversations">
        <div className="sr-card-heading">
          <div>
            <h3>Recent conversations</h3>
            <p>See what your AI and customers are talking about</p>
          </div>

          <Link href="/dashboard/inbox" className="sr-card-view-all">
            View all conversations
            <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="sr-conversation-table-wrapper">
          <table className="sr-conversation-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Last message</th>
                <th>Channel</th>
                <th>Intent</th>
                <th>Status</th>
                <th>Time</th>
                <th />
              </tr>
            </thead>

            <tbody>
              {conversations.map((conversation) => {
                const ChannelIcon = conversation.channelIcon;

                return (
                  <tr key={conversation.name}>
                    <td>
                      <div className="sr-table-customer">
                        <div
                          className={`sr-customer-avatar sr-avatar-${conversation.color}`}
                        >
                          {conversation.initials}
                        </div>

                        <strong>{conversation.name}</strong>
                      </div>
                    </td>

                    <td>
                      <span className="sr-table-message">
                        {conversation.message}
                      </span>
                    </td>

                    <td>
                      <span className="sr-table-channel">
                        <ChannelIcon size={15} />
                        {conversation.channel}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`sr-table-intent sr-intent-${conversation.intentColor}`}
                      >
                        {conversation.intent}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`sr-table-status sr-status-${conversation.statusColor}`}
                      >
                        <span />
                        {conversation.status}
                      </span>
                    </td>

                    <td>
                      <span className="sr-table-time">
                        {conversation.time}
                      </span>
                    </td>

                    <td>
                      <Link
                        href="/dashboard/inbox"
                        className="sr-table-open"
                        aria-label={`Open conversation with ${conversation.name}`}
                      >
                        <ChevronRight size={17} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="sr-mobile-conversation-list">
          {conversations.map((conversation) => {
            const ChannelIcon = conversation.channelIcon;

            return (
              <Link
                href="/dashboard/inbox"
                className="sr-mobile-conversation"
                key={conversation.name}
              >
                <div
                  className={`sr-customer-avatar sr-avatar-${conversation.color}`}
                >
                  {conversation.initials}
                </div>

                <div className="sr-mobile-conversation-info">
                  <div className="sr-mobile-conversation-top">
                    <strong>{conversation.name}</strong>
                    <span>{conversation.time}</span>
                  </div>

                  <p>{conversation.message}</p>

                  <div className="sr-mobile-conversation-bottom">
                    <span className="sr-table-channel">
                      <ChannelIcon size={14} />
                      {conversation.channel}
                    </span>

                    <span
                      className={`sr-table-status sr-status-${conversation.statusColor}`}
                    >
                      <span />
                      {conversation.status}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Bottom Section */}
      <section className="sr-overview-bottom">
        {/* Activity */}
        <div className="sr-overview-card sr-activity-card">
          <div className="sr-card-heading">
            <div>
              <h3>Recent activity</h3>
              <p>Latest updates from your workspace</p>
            </div>

            <button
              className="sr-card-more-button"
              aria-label="More activity options"
            >
              <MoreHorizontal size={19} />
            </button>
          </div>

          <div className="sr-activity-list">
            {activities.map((activity, index) => {
              const Icon = activity.icon;

              return (
                <div className="sr-activity-item" key={index}>
                  <div className={`sr-activity-icon sr-activity-${activity.color}`}>
                    <Icon size={17} />
                  </div>

                  <div className="sr-activity-content">
                    <strong>{activity.title}</strong>
                    <p>{activity.description}</p>
                  </div>

                  <span className="sr-activity-time">{activity.time}</span>
                </div>
              );
            })}
          </div>

          <Link
            href="/dashboard/analytics"
            className="sr-activity-footer-link"
          >
            View all activity
            <ChevronRight size={16} />
          </Link>
        </div>

        {/* Channels */}
        <div className="sr-overview-card sr-channels-card">
          <div className="sr-card-heading">
            <div>
              <h3>Connected channels</h3>
              <p>Manage your business messaging channels</p>
            </div>

            <Link
              href="/dashboard/integrations"
              className="sr-card-more-button"
              aria-label="Manage channels"
            >
              <Settings2 size={18} />
            </Link>
          </div>

          <div className="sr-channel-list">
            <div className="sr-channel-item">
              <div className="sr-channel-icon sr-channel-whatsapp">
                <MessageCircle size={20} />
              </div>

              <div className="sr-channel-info">
                <strong>WhatsApp Business</strong>
                <span>Not connected</span>
              </div>

              <span className="sr-channel-disconnected">
                <CircleDot size={13} />
                Connect
              </span>
            </div>

            <div className="sr-channel-item">
              <div className="sr-channel-icon sr-channel-instagram">
                <Instagram size={20} />
              </div>

              <div className="sr-channel-info">
                <strong>Instagram</strong>
                <span>Not connected</span>
              </div>

              <span className="sr-channel-disconnected">
                <CircleDot size={13} />
                Connect
              </span>
            </div>

            <div className="sr-channel-item">
              <div className="sr-channel-icon sr-channel-messenger">
                <Facebook size={20} />
              </div>

              <div className="sr-channel-info">
                <strong>Facebook Messenger</strong>
                <span>Not connected</span>
              </div>

              <span className="sr-channel-disconnected">
                <CircleDot size={13} />
                Connect
              </span>
            </div>

            <div className="sr-channel-item">
              <div className="sr-channel-icon sr-channel-email">
                <Mail size={20} />
              </div>

              <div className="sr-channel-info">
                <strong>Email</strong>
                <span>Not connected</span>
              </div>

              <span className="sr-channel-disconnected">
                <CircleDot size={13} />
                Connect
              </span>
            </div>
          </div>

          <Link
            href="/dashboard/integrations"
            className="sr-connect-channel-button"
          >
            <Zap size={16} />
            Connect a channel
            <ArrowUpRight size={15} />
          </Link>
        </div>

        {/* Quick Actions */}
        <div className="sr-overview-card sr-quick-actions-card">
          <div className="sr-card-heading">
            <div>
              <h3>Quick actions</h3>
              <p>Manage your AI assistant</p>
            </div>
          </div>

          <Link
            href="/dashboard/automation"
            className="sr-quick-action"
          >
            <div className="sr-quick-action-icon sr-quick-purple">
              <Bot size={18} />
            </div>

            <div>
              <strong>Configure AI automation</strong>
              <span>Set your reply rules and behavior</span>
            </div>

            <ChevronRight size={17} />
          </Link>

          <Link
            href="/dashboard/knowledge"
            className="sr-quick-action"
          >
            <div className="sr-quick-action-icon sr-quick-blue">
              <BrainCircuitIcon />
            </div>

            <div>
              <strong>Train your AI</strong>
              <span>Teach it about your business</span>
            </div>

            <ChevronRight size={17} />
          </Link>

          <Link
            href="/dashboard/integrations"
            className="sr-quick-action"
          >
            <div className="sr-quick-action-icon sr-quick-green">
              <Zap size={18} />
            </div>

            <div>
              <strong>Connect messaging channels</strong>
              <span>Bring customer messages into one inbox</span>
            </div>

            <ChevronRight size={17} />
          </Link>

          <Link
            href="/dashboard/analytics"
            className="sr-quick-action"
          >
            <div className="sr-quick-action-icon sr-quick-orange">
              <Activity size={18} />
            </div>

            <div>
              <strong>Explore AI analytics</strong>
              <span>Track performance and customer activity</span>
            </div>

            <ChevronRight size={17} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="sr-overview-footer">
        <span>
          <span className="sr-footer-status-dot" />
          SleepReply AI systems operational
        </span>

        <span>Made for businesses that never want to miss a customer.</span>
      </footer>
    </div>
  );
}

function BrainCircuitIcon() {
  return <Sparkles size={18} />;
}