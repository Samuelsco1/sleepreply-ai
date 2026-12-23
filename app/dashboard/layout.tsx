
"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import "./overview.css";
import "./sidebar.css";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBranding } from "@/lib/installation/use-branding";

type IconName =
  | "dashboard"
  | "inbox"
  | "bot"
  | "brain"
  | "users"
  | "chart"
  | "settings"
  | "plug"
  | "card"
  | "help"
  | "bell"
  | "search"
  | "menu"
  | "close"
  | "chevron"
  | "sparkles"
  | "moon"
  | "arrowUp"
  | "zap"
  | "message"
  | "robot"
  | "cloud"
  | "package"
  | "target";

function Icon({
  name,
  size = 18,
  strokeWidth = 1.8,
  className,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    xmlns: "http://www.w3.org/2000/svg",
    "aria-hidden": true as const,
    className,
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="8" height="8" rx="2" />
          <rect x="13" y="3" width="8" height="5" rx="2" />
          <rect x="13" y="10" width="8" height="11" rx="2" />
          <rect x="3" y="13" width="8" height="8" rx="2" />
        </svg>
      );

    case "inbox":
      return (
        <svg {...props}>
          <path d="M4 4h16l2 10v5H2v-5L4 4Z" />
          <path d="M2 14h6l2 3h4l2-3h6" />
        </svg>
      );

    case "bot":
    case "robot":
      return (
        <svg {...props}>
          <rect x="4" y="7" width="16" height="13" rx="3" />
          <path d="M12 3v4M8 12h.01M16 12h.01M8 16h8" />
          <path d="M2 11v5M22 11v5" />
        </svg>
      );

    case "brain":
      return (
        <svg {...props}>
          <path d="M12 4a4 4 0 0 0-7 3 4 4 0 0 0-1 7 4 4 0 0 0 3 6h5V4Z" />
          <path d="M12 4a4 4 0 0 1 7 3 4 4 0 0 1 1 7 4 4 0 0 1-3 6h-5V4Z" />
          <path d="M8 8v2M7 14h3M16 8v2M14 14h3" />
        </svg>
      );

    case "users":
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );

    case "chart":
      return (
        <svg {...props}>
          <path d="M3 3v18h18" />
          <path d="m7 14 4-4 4 3 5-7" />
        </svg>
      );

    case "settings":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3" />
          <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.8 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.8-1l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.8-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.8 1l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" />
        </svg>
      );

    case "plug":
      return (
        <svg {...props}>
          <path d="M9 7V3M15 7V3M6 7h12v5a6 6 0 0 1-6 6v3M12 18v3" />
        </svg>
      );

    case "card":
      return (
        <svg {...props}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20M6 15h4" />
        </svg>
      );

    case "help":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <path d="M9.1 9a3 3 0 1 1 5.4 1.8c-1.2 1.1-2.5 1.5-2.5 3.2M12 17h.01" />
        </svg>
      );

    case "bell":
      return (
        <svg {...props}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
        </svg>
      );

    case "search":
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
      );

    case "menu":
      return (
        <svg {...props}>
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      );

    case "close":
      return (
        <svg {...props}>
          <path d="m18 6-12 12M6 6l12 12" />
        </svg>
      );

    case "chevron":
      return (
        <svg {...props}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );

    case "sparkles":
      return (
        <svg {...props}>
          <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
          <path d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z" />
        </svg>
      );

    case "moon":
      return (
        <svg {...props}>
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 9 9 0 1 0 20.5 14.5Z" />
        </svg>
      );

    case "arrowUp":
      return (
        <svg {...props}>
          <path d="M7 17 17 7M8 7h9v9" />
        </svg>
      );

    case "zap":
      return (
        <svg {...props}>
          <path d="m13 2-9 12h7l-1 8 10-13h-7l0-7Z" />
        </svg>
      );

    case "message":
      return (
        <svg {...props}>
          <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.1A8.5 8.5 0 1 1 21 11.5Z" />
        </svg>
      );

    case "cloud":
      return (
        <svg {...props}>
          <path d="M20 16.5a4.5 4.5 0 0 0-1.5-8.7A6.5 6.5 0 0 0 6 6.5a5 5 0 0 0 0 10h14Z" />
        </svg>
      );

    case "package":
      return (
        <svg {...props}>
          <path d="m12 3 9 5-9 5-9-5 9-5Z" />
          <path d="M3 8v8l9 5 9-5V8M12 13v8" />
        </svg>
      );

    case "target":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1" />
        </svg>
      );

    default:
      return null;
  }
}

const mainNavigation = [
  {
    title: "WORKSPACE",
    items: [
      { label: "Overview", href: "/dashboard", icon: "dashboard" as IconName },
      { label: "Inbox", href: "/dashboard/inbox", icon: "inbox" as IconName, badge: "12" },
      { label: "Contacts", href: "/dashboard/contacts", icon: "users" as IconName },
      { label: "Leads", href: "/dashboard/leads", icon: "target" as IconName },
      { label: "Products", href: "/dashboard/products", icon: "package" as IconName },
    ],
  },
  {
    title: "AI AUTOMATION",
    items: [
      { label: "AI Auto-Reply", href: "/dashboard/automation", icon: "bot" as IconName },
      { label: "AI Agent", href: "/dashboard/ai-agent", icon: "robot" as IconName },
      { label: "Train Your AI", href: "/dashboard/knowledge", icon: "brain" as IconName },
      { label: "Sales Robot", href: "/dashboard/sales-robot", icon: "sparkles" as IconName },
      { label: "Cloud Browser", href: "/dashboard/cloud-browser", icon: "cloud" as IconName },
      { label: "Integrations", href: "/dashboard/integrations", icon: "plug" as IconName },
    ],
  },
  {
    title: "BUSINESS",
    items: [
      { label: "Analytics", href: "/dashboard/analytics", icon: "chart" as IconName },
      { label: "Billing & Plans", href: "/dashboard/billing", icon: "card" as IconName },
      { label: "Team Management", href: "/dashboard/team", icon: "users" as IconName },
      { label: "Settings", href: "/dashboard/settings", icon: "settings" as IconName },
      { label: "Help & Support", href: "/dashboard/help-support", icon: "help" as IconName },
    ],
  },
];

export default function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { branding, loading: brandingLoading } = useBranding();

  const companyName = branding.companyName || "SleepReply AI";
  const companyInitial = companyName.trim().charAt(0).toUpperCase() || "B";

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const searchablePages = useMemo(
    () => mainNavigation.flatMap((section) => section.items.map((item) => ({ ...item, section: section.title }))),
    []
  );
  const filteredPages = searchablePages.filter((item) =>
    `${item.label} ${item.section} ${item.href}`.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const handleKeys = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
  }, []);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const currentPage = mainNavigation
    .flatMap((section) => section.items)
    .find((item) => isActive(item.href))?.label;

  const pageTitle =
    currentPage ||
    pathname
      .split("/")
      .filter(Boolean)
      .slice(1)
      .map((segment) =>
        segment.replace(/[-_]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
      )
      .join(" / ") ||
    "Overview";

  return (
    <div className="sr-dashboard">
      {sidebarOpen && (
        <div
          className="sr-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {searchOpen && (
        <div className="sr-search-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSearchOpen(false);
        }}>
          <section className="sr-search-dialog" role="dialog" aria-modal="true" aria-label="Search dashboard pages">
            <div className="sr-search-dialog-input">
              <Icon name="search" size={19} />
              <input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search pages, tools and settings…"
                aria-label="Search dashboard"
              />
              <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search">Esc</button>
            </div>
            <div className="sr-search-results">
              {filteredPages.length ? filteredPages.map((item) => (
                <Link key={item.href} href={item.href} className="sr-search-result" onClick={() => setSearchOpen(false)}>
                  <span className="sr-search-result-icon"><Icon name={item.icon} size={17} /></span>
                  <span><strong>{item.label}</strong><small>{item.section}</small></span>
                  <span className="sr-search-result-arrow">↵</span>
                </Link>
              )) : <p className="sr-search-empty">No dashboard pages match “{searchQuery}”.</p>}
            </div>
            <footer className="sr-search-footer">Navigate to a page · Press <kbd>Esc</kbd> to close</footer>
          </section>
        </div>
      )}

      <aside className={`sr-sidebar ${sidebarOpen ? "sr-sidebar-open" : ""}`}>
        <div className="sr-sidebar-brand">
          <Link href="/" className="sr-brand" onClick={() => setSidebarOpen(false)}>
            {branding.logoUrl ? (
              <span className="sr-brand-logo-frame" aria-hidden="true">
                <img src={branding.logoUrl} alt="" className="sr-brand-logo" />
              </span>
            ) : (
              <span className="sr-brand-icon">
                <Icon name="moon" size={20} strokeWidth={2.4} />
                <span className="sr-brand-sparkle">
                  <Icon name="sparkles" size={9} />
                </span>
              </span>
            )}

            <span className="sr-brand-text">{companyName}</span>
          </Link>

          <button
            className="sr-mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <button className="sr-workspace-switcher" type="button">
          <div className="sr-workspace-avatar">{companyInitial}</div>
          <div className="sr-workspace-info">
            <span className="sr-workspace-label">Workspace</span>
            <span className="sr-workspace-name">
              {brandingLoading ? "Loading workspace…" : companyName}
            </span>
          </div>
          <Icon name="chevron" size={16} className="sr-workspace-chevron" />
        </button>

        <nav className="sr-sidebar-nav" aria-label="Dashboard navigation">
          {mainNavigation.map((section) => (
            <div className="sr-nav-section" key={section.title}>
              <p className="sr-nav-section-title">{section.title}</p>

              {section.items.map((item) => {
                const active = isActive(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`sr-nav-link ${active ? "sr-nav-link-active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon
                      name={item.icon}
                      size={18}
                      strokeWidth={active ? 2.2 : 1.8}
                    />

                    <span>{item.label}</span>

                    {"badge" in item && item.badge && (
                      <span className="sr-nav-badge">{item.badge}</span>
                    )}

                    {item.label === "AI Auto-Reply" && (
                      <span className="sr-nav-live-dot" />
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sr-sidebar-bottom">
          <div className="sr-upgrade-card">
            <div className="sr-upgrade-icon">
              <Icon name="zap" size={17} />
            </div>

            <h4>Unlock more AI power</h4>

            <p>
              Let your AI handle more conversations while you focus on growing
              your business.
            </p>

            <Link href="/dashboard/billing" className="sr-upgrade-button">
              Upgrade plan <Icon name="arrowUp" size={15} />
            </Link>
          </div>

          <div className="sr-sidebar-profile">
            <div className="sr-profile-avatar">{companyInitial}</div>

            <div className="sr-profile-info">
              <span className="sr-profile-name">{companyName} Admin</span>
              <span className="sr-profile-email">owner@example.com</span>
            </div>

            <button className="sr-profile-menu" aria-label="Profile options" type="button">
              <Icon name="chevron" size={17} />
            </button>
          </div>
        </div>
      </aside>

      <div className="sr-dashboard-main">
        <header className="sr-dashboard-header">
          <div className="sr-header-left">
            <button
              className="sr-mobile-menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              type="button"
            >
              <Icon name="menu" size={21} />
            </button>

            <div className="sr-header-breadcrumb">
              <strong>Overview</strong>
            </div>
          </div>

          <div className="sr-header-actions">
            <button className="sr-header-search" type="button" onClick={() => {
              setSearchOpen(true);
              setNotificationsOpen(false);
              setProfileOpen(false);
            }} aria-label="Search dashboard pages">
              <Icon name="search" size={17} />
              <span>Search anything</span>
              <kbd>⌘ K</kbd>
            </button>

            <div className="sr-notification-wrapper">
              <button
                className="sr-header-icon-button"
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                aria-label="Notifications"
                type="button"
              >
                <Icon name="bell" size={19} />
                <span className="sr-notification-dot" />
              </button>

              {notificationsOpen && (
                <div className="sr-notification-popover">
                  <div className="sr-notification-popover-header">
                    <strong>Notifications</strong>
                    <span>Today</span>
                  </div>

                  <Link
                    href="/dashboard/inbox"
                    className="sr-notification-item sr-notification-link"
                    onClick={() => setNotificationsOpen(false)}
                  >
                    <div className="sr-notification-item-icon">
                      <Icon name="message" size={16} />
                    </div>
                    <div>
                      <strong>New conversations</strong>
                      <p>Open your inbox to view and reply to customer messages.</p>
                    </div>
                  </Link>

                  <Link
                    href="/dashboard/automation"
                    className="sr-notification-item sr-notification-link"
                    onClick={() => setNotificationsOpen(false)}
                  >
                    <div className="sr-notification-item-icon sr-notification-ai">
                      <Icon name="sparkles" size={16} />
                    </div>
                    <div>
                      <strong>AI assistant ready</strong>
                      <p>Open AI Auto-Reply to configure your assistant.</p>
                    </div>
                  </Link>
                </div>
              )}
            </div>

            <div className="sr-header-divider" />

            <div className="sr-profile-dropdown-wrap">
              <button className="sr-header-profile" type="button" onClick={() => {
                setProfileOpen((open) => !open);
                setNotificationsOpen(false);
              }} aria-expanded={profileOpen} aria-label="Open account menu">
                <div className="sr-header-avatar">{companyInitial}</div>
                <Icon name="chevron" size={15} />
              </button>
              {profileOpen && (
                <div className="sr-profile-dropdown">
                  <div className="sr-profile-dropdown-heading">
                    <div className="sr-header-avatar">{companyInitial}</div>
                    <span><strong>{companyName} Admin</strong><small>Workspace account</small></span>
                  </div>
                  <Link href="/dashboard/settings" onClick={() => setProfileOpen(false)}>Account & Settings</Link>
                  <Link href="/dashboard/team" onClick={() => setProfileOpen(false)}>Team Management</Link>
                  <Link href="/dashboard/billing" onClick={() => setProfileOpen(false)}>Billing & Plans</Link>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="sr-dashboard-content">{children}</main>
      </div>
    </div>
  );
}
