"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import "./overview.css";
import Link from "next/link";
import { usePathname } from "next/navigation";

type IconName =
  | "dashboard" | "inbox" | "bot" | "brain" | "users" | "chart"
  | "settings" | "plug" | "card" | "help" | "bell" | "search"
  | "menu" | "close" | "chevron" | "sparkles" | "moon" | "arrowUp"
  | "zap" | "message";

function Icon({
  name,
  size = 18,
  strokeWidth = 1.8,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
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
  };

  switch (name) {
    case "dashboard":
      return <svg {...props}><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/></svg>;
    case "inbox":
      return <svg {...props}><path d="M4 4h16l2 10v5H2v-5L4 4Z"/><path d="M2 14h6l2 3h4l2-3h6"/></svg>;
    case "bot":
      return <svg {...props}><rect x="4" y="7" width="16" height="13" rx="3"/><path d="M12 3v4M8 12h.01M16 12h.01M8 16h8"/><path d="M2 11v5M22 11v5"/></svg>;
    case "brain":
      return <svg {...props}><path d="M12 4a4 4 0 0 0-7 3 4 4 0 0 0-1 7 4 4 0 0 0 3 6h5V4Z"/><path d="M12 4a4 4 0 0 1 7 3 4 4 0 0 1 1 7 4 4 0 0 1-3 6h-5V4Z"/><path d="M8 8v2M7 14h3M16 8v2M14 14h3"/></svg>;
    case "users":
      return <svg {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
    case "chart":
      return <svg {...props}><path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 5-7"/></svg>;
    case "settings":
      return <svg {...props}><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.8 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.8-1l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.8-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.8 1l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z"/></svg>;
    case "plug":
      return <svg {...props}><path d="M9 7V3M15 7V3M6 7h12v5a6 6 0 0 1-6 6v3M12 18v3"/></svg>;
    case "card":
      return <svg {...props}><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/></svg>;
    case "help":
      return <svg {...props}><circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 1 1 5.4 1.8c-1.2 1.1-2.5 1.5-2.5 3.2M12 17h.01"/></svg>;
    case "bell":
      return <svg {...props}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>;
    case "search":
      return <svg {...props}><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>;
    case "menu":
      return <svg {...props}><path d="M4 6h16M4 12h16M4 18h16"/></svg>;
    case "close":
      return <svg {...props}><path d="m18 6-12 12M6 6l12 12"/></svg>;
    case "chevron":
      return <svg {...props}><path d="m6 9 6 6 6-6"/></svg>;
    case "sparkles":
      return <svg {...props}><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z"/></svg>;
    case "moon":
      return <svg {...props}><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 9 9 0 1 0 20.5 14.5Z"/></svg>;
    case "arrowUp":
      return <svg {...props}><path d="M7 17 17 7M8 7h9v9"/></svg>;
    case "zap":
      return <svg {...props}><path d="m13 2-9 12h7l-1 8 10-13h-7l0-7Z"/></svg>;
    case "message":
      return <svg {...props}><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.1A8.5 8.5 0 1 1 21 11.5Z"/></svg>;
  }
}

const mainNavigation = [
  {
    title: "WORKSPACE",
    items: [
      { label: "Overview", href: "/dashboard", icon: "dashboard" as IconName },
      { label: "Inbox", href: "/dashboard/inbox", icon: "inbox" as IconName, badge: "12" },
      { label: "Contacts & Leads", href: "/dashboard/contacts", icon: "users" as IconName },
    ],
  },
  {
    title: "AI AUTOMATION",
    items: [
      { label: "AI Auto-Reply", href: "/dashboard/automation", icon: "bot" as IconName },
      { label: "Train Your AI", href: "/dashboard/knowledge", icon: "brain" as IconName },
      { label: "Integrations", href: "/dashboard/integrations", icon: "plug" as IconName },
    ],
  },
  {
    title: "BUSINESS",
    items: [
      { label: "Analytics", href: "/dashboard/analytics", icon: "chart" as IconName },
      { label: "Billing & Plans", href: "/dashboard/billing", icon: "card" as IconName },
      { label: "Settings", href: "/dashboard/settings", icon: "settings" as IconName },
    ],
  },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);

  const allNavigationItems = useMemo(
    () => mainNavigation.flatMap((section) => section.items),
    []
  );

  const searchResults = allNavigationItems.filter((item) =>
    item.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        setNotificationsOpen(false);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="sr-dashboard">
      {sidebarOpen && (
        <div className="sr-sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`sr-sidebar ${sidebarOpen ? "sr-sidebar-open" : ""}`}>
        <div className="sr-sidebar-brand">
          <Link href="/" className="sr-brand" onClick={() => setSidebarOpen(false)}>
            <span className="sr-brand-icon">
              <Icon name="moon" size={20} strokeWidth={2.4} />
              <span className="sr-brand-sparkle"><Icon name="sparkles" size={9} /></span>
            </span>
            <span className="sr-brand-text">SleepReply<span>AI</span></span>
          </Link>

          <button className="sr-mobile-close" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar">
            <Icon name="close" size={20} />
          </button>
        </div>

        <button className="sr-workspace-switcher">
          <div className="sr-workspace-avatar">S</div>
          <div className="sr-workspace-info">
            <span className="sr-workspace-label">Workspace</span>
            <span className="sr-workspace-name">My Business</span>
          </div>
          <span className="sr-workspace-chevron">
            <Icon name="chevron" size={16} />
          </span>
        </button>

        <nav className="sr-sidebar-nav">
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
                  >
                    <Icon name={item.icon} size={18} strokeWidth={active ? 2.2 : 1.8} />
                    <span>{item.label}</span>
                    {item.badge && <span className="sr-nav-badge">{item.badge}</span>}
                    {item.label === "AI Auto-Reply" && <span className="sr-nav-live-dot" />}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sr-sidebar-bottom">
          <div className="sr-upgrade-card">
            <div className="sr-upgrade-icon"><Icon name="zap" size={17} /></div>
            <h4>Unlock more AI power</h4>
            <p>Let your AI handle more conversations while you focus on growing your business.</p>
            <Link href="/dashboard/billing" className="sr-upgrade-button">
              Upgrade plan <Icon name="arrowUp" size={15} />
            </Link>
          </div>

          <Link href="/dashboard/help" className="sr-help-link">
            <Icon name="help" size={17} />
            <span>Help & Support</span>
          </Link>

          <div className="sr-sidebar-profile">
            <div className="sr-profile-avatar">S</div>
            <div className="sr-profile-info">
              <span className="sr-profile-name">Business Owner</span>
              <span className="sr-profile-email">owner@example.com</span>
            </div>
            <button className="sr-profile-menu" aria-label="Profile options">
              <Icon name="chevron" size={17} />
            </button>
          </div>
        </div>
      </aside>

      <div className="sr-dashboard-main">
        <header className="sr-dashboard-header">
          <div className="sr-header-left">
            <button className="sr-mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar">
              <Icon name="menu" size={21} />
            </button>
            <div className="sr-header-breadcrumb">
              <span>Workspace</span>
              <span className="sr-breadcrumb-divider">/</span>
              <strong>
                {mainNavigation.flatMap((section) => section.items).find((item) => isActive(item.href))?.label || "Overview"}
              </strong>
            </div>
          </div>

          <div className="sr-header-actions">
            <button
              type="button"
              className="sr-header-search"
              onClick={() => { setSearchOpen(true); setNotificationsOpen(false); }}
              aria-label="Open dashboard search"
            >
              <Icon name="search" size={17} />
              <span>Search anything</span>
              <kbd>Ctrl K</kbd>
            </button>

            {searchOpen && (
              <div className="sr-search-overlay" role="dialog" aria-modal="true" aria-label="Dashboard search">
                <div className="sr-search-panel">
                  <div className="sr-search-input-row">
                    <Icon name="search" size={19} />
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Search dashboard pages..."
                      aria-label="Search dashboard pages"
                    />
                    <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search">Esc</button>
                  </div>
                  <div className="sr-search-results">
                    <p className="sr-search-results-label">NAVIGATION</p>
                    {searchResults.length ? searchResults.map((item) => (
                      <Link key={item.href} href={item.href} className="sr-search-result" onClick={() => { setSearchOpen(false); setSearchQuery(""); setSidebarOpen(false); }}>
                        <Icon name={item.icon} size={17} />
                        <span>{item.label}</span>
                        <span className="sr-search-result-enter">↵</span>
                      </Link>
                    )) : <p className="sr-search-empty">No dashboard pages match “{searchQuery}”.</p>}
                  </div>
                </div>
                <button className="sr-search-backdrop" type="button" aria-label="Close search overlay" onClick={() => setSearchOpen(false)} />
              </div>
            )}

            <div className="sr-notification-wrapper" ref={notificationRef}>
              <button
                className="sr-header-icon-button"
                onClick={() => { setNotificationsOpen((open) => !open); setSearchOpen(false); }}
                aria-label="Notifications"
              >
                <Icon name="bell" size={19} />
                <span className="sr-notification-dot" />
              </button>

              {notificationsOpen && (
                <div className="sr-notification-popover" role="dialog" aria-label="Notifications">
                  <div className="sr-notification-popover-header">
                    <strong>Notifications</strong>
                    <span>Today</span>
                  </div>
                  <div className="sr-notification-item">
                    <div className="sr-notification-item-icon"><Icon name="message" size={16} /></div>
                    <div>
                      <strong>New conversations</strong>
                      <p>You have new customer messages waiting in your inbox.</p>
                    </div>
                  </div>
                  <div className="sr-notification-item">
                    <div className="sr-notification-item-icon sr-notification-ai"><Icon name="sparkles" size={16} /></div>
                    <div>
                      <strong>AI assistant ready</strong>
                      <p>Your AI workspace is ready to be configured.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="sr-header-divider" />
            <button className="sr-header-profile">
              <div className="sr-header-avatar">S</div>
              <Icon name="chevron" size={15} />
            </button>
          </div>
        </header>

        <main className="sr-dashboard-content">{children}</main>
      </div>
    </div>
  );
}
