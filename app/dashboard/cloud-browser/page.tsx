"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import "./cloud-browser.css";

type BrowserBookmark = {
  id: string;
  workspace_id: string;
  title: string;
  url: string;
  category: string | null;
  created_at: string;
};

type BrowserStatus = "idle" | "connecting" | "running" | "error";
type Activity = { id: string; message: string; time: string; kind?: "success" | "error" | "info" };
type BrowserSession = { id: string; status?: string; url?: string; screenshotUrl?: string; message?: string };

const EMPTY_BOOKMARK = { title: "", url: "", category: "General" };
const QUICK_ACTIONS = [
  "Open a website and summarize the page",
  "Find unread messages in my connected inbox",
  "Open my CRM and locate recent leads",
  "Navigate to a website and fill out a form",
];

function normalizeUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export default function CloudBrowserPage() {
  const [bookmarks, setBookmarks] = useState<BrowserBookmark[]>([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_BOOKMARK);

  const [browserStatus, setBrowserStatus] = useState<BrowserStatus>("idle");
  const [session, setSession] = useState<BrowserSession | null>(null);
  const [command, setCommand] = useState("");
  const [commandBusy, setCommandBusy] = useState(false);
  const [activity, setActivity] = useState<Activity[]>([
    { id: "welcome", message: "Cloud Browser workspace ready. Start a session to begin.", time: new Date().toLocaleTimeString(), kind: "info" },
  ]);
  const [backendMessage, setBackendMessage] = useState("Browser execution service is not configured yet.");

  const addActivity = (message: string, kind: Activity["kind"] = "info") => {
    setActivity((current) => [{ id: `${Date.now()}-${Math.random()}`, message, time: new Date().toLocaleTimeString(), kind }, ...current].slice(0, 30));
  };

  const loadBookmarks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Please sign in to manage browser bookmarks.");
      const { data: workspace, error: workspaceError } = await supabase
        .from("workspaces").select("id").eq("owner_id", user.id).maybeSingle();
      if (workspaceError) throw workspaceError;
      if (!workspace) throw new Error("No workspace was found for this account.");
      setWorkspaceId(workspace.id);
      const { data, error: bookmarkError } = await supabase
        .from("browser_bookmarks").select("id,workspace_id,title,url,category,created_at")
        .eq("workspace_id", workspace.id).order("created_at", { ascending: false });
      if (bookmarkError) throw bookmarkError;
      setBookmarks((data ?? []) as BrowserBookmark[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load bookmarks. Confirm the browser_bookmarks table exists.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void loadBookmarks(); }, [loadBookmarks]);

  const filtered = useMemo(() => bookmarks.filter((bookmark) => {
    const query = search.toLowerCase().trim();
    const matches = !query || bookmark.title.toLowerCase().includes(query) || bookmark.url.toLowerCase().includes(query) || (bookmark.category || "").toLowerCase().includes(query);
    return matches && (category === "all" || bookmark.category === category);
  }), [bookmarks, search, category]);

  const categories = useMemo(() => ["all", ...Array.from(new Set(bookmarks.map((b) => b.category || "General")))], [bookmarks]);

  async function addBookmark(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspaceId) return;
    const url = normalizeUrl(form.url);
    try {
      const parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
    } catch { setError("Enter a valid website URL."); return; }
    if (!form.title.trim()) { setError("Enter a bookmark title."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: insertError } = await supabase.from("browser_bookmarks").insert({ workspace_id: workspaceId, title: form.title.trim(), url, category: form.category.trim() || "General" });
      if (insertError) throw insertError;
      setNotice("Bookmark saved."); setForm(EMPTY_BOOKMARK); setShowForm(false); await loadBookmarks();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save bookmark."); }
    finally { setSaving(false); }
  }

  async function deleteBookmark(bookmark: BrowserBookmark) {
    if (!window.confirm(`Remove bookmark "${bookmark.title}"?`)) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: deleteError } = await supabase.from("browser_bookmarks").delete().eq("id", bookmark.id).eq("workspace_id", workspaceId);
      if (deleteError) throw deleteError;
      setNotice("Bookmark removed."); await loadBookmarks();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to remove bookmark."); }
    finally { setSaving(false); }
  }

  async function startBrowser() {
    setBrowserStatus("connecting"); setBackendMessage("Requesting a secure remote browser session…"); addActivity("Starting a cloud browser session…");
    try {
      const response = await fetch("/api/cloud-browser/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspaceId }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || result.message || "Browser service is not configured.");
      if (!result.session) throw new Error("The browser API returned no session details.");
      setSession(result.session); setBrowserStatus("running"); setBackendMessage("Remote browser session is active."); addActivity("Cloud browser session started.", "success");
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unable to start browser session.";
      setBrowserStatus("error"); setBackendMessage(message); addActivity(message, "error");
    }
  }

  async function stopBrowser() {
    if (!session) { setBrowserStatus("idle"); return; }
    try {
      const response = await fetch("/api/cloud-browser/session", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId: session.id, workspaceId }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Unable to stop browser session.");
      addActivity("Cloud browser session stopped.", "success");
    } catch (e) { addActivity(e instanceof Error ? e.message : "Session stop failed.", "error"); }
    setSession(null); setBrowserStatus("idle"); setBackendMessage("Browser session stopped.");
  }

  async function runCommand(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!command.trim()) return;
    if (!session) { setBackendMessage("Start a browser session before sending commands."); addActivity("Command not sent: no active browser session.", "error"); return; }
    setCommandBusy(true); addActivity(`Command submitted: ${command.trim()}`);
    try {
      const response = await fetch("/api/cloud-browser/command", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspaceId, sessionId: session.id, command: command.trim() }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || result.message || "Command failed.");
      if (result.session) setSession(result.session);
      addActivity(result.message || "Browser task completed.", "success"); setBackendMessage(result.message || "Command completed."); setCommand("");
    } catch (e) { const message = e instanceof Error ? e.message : "Unable to execute command."; addActivity(message, "error"); setBackendMessage(message); }
    finally { setCommandBusy(false); }
  }

  return (
    <main className="sr-cloud-browser-page">
      <header className="sr-cloud-browser-header">
        <div><div className="sr-cloud-browser-breadcrumb">Dashboard <span>/ Cloud Browser</span></div><h1>AI Cloud Browser</h1><p>Control a remote browser, run web tasks with natural-language commands, and keep your team’s links organized.</p></div>
        <button className="sr-cloud-browser-primary" type="button" onClick={() => setShowForm(true)}>＋ Add bookmark</button>
      </header>

      <section className="sr-cloud-browser-hero"><div className="sr-cloud-browser-hero-icon">☁</div><div><strong>Your AI-powered web workspace</strong><p>Start a remote session, tell the assistant what to do, and monitor task progress. Browser automation needs a configured server-side execution provider.</p></div><span className={`sr-cb-status sr-cb-status-${browserStatus}`}>{browserStatus === "running" ? "● Live session" : browserStatus === "connecting" ? "◌ Connecting" : browserStatus === "error" ? "● Setup needed" : "○ Idle"}</span></section>

      {error && <div className="sr-cloud-browser-alert error">{error}</div>}{notice && <div className="sr-cloud-browser-alert success">{notice}</div>}

      <section className="sr-cb-workspace">
        <div className="sr-cb-browser-panel">
          <div className="sr-cb-panel-head"><div><span className="sr-cb-eyebrow">REMOTE ENVIRONMENT</span><h2>Browser session</h2></div><div className="sr-cb-session-actions">{browserStatus !== "running" ? <button type="button" className="sr-cloud-browser-primary" disabled={browserStatus === "connecting" || !workspaceId} onClick={() => void startBrowser()}>{browserStatus === "connecting" ? "Connecting…" : "▶ Start browser"}</button> : <button type="button" className="sr-cb-stop" onClick={() => void stopBrowser()}>■ Stop session</button>}</div></div>
          <div className="sr-cb-browser-screen">
            {session?.screenshotUrl ? <img className="sr-cb-screenshot" src={session.screenshotUrl} alt="Live remote browser preview" /> : <div className="sr-cb-screen-placeholder"><div className="sr-cb-screen-symbol">▣</div><strong>{browserStatus === "running" ? "Remote browser is running" : browserStatus === "connecting" ? "Preparing secure browser…" : "Your browser preview appears here"}</strong><p>{browserStatus === "running" ? "Send a command below to navigate and interact with websites." : "Start a session to connect the remote browser. A provider must be configured on your server."}</p>{session?.url && <a href={session.url} target="_blank" rel="noopener noreferrer">Open session view ↗</a>}</div>}
            <div className="sr-cb-screen-footer"><span><i className={browserStatus === "running" ? "sr-cb-dot live" : "sr-cb-dot"} />{browserStatus === "running" ? "Session active" : browserStatus === "connecting" ? "Connecting" : "Not connected"}</span><span>Encrypted session · Workspace scoped</span></div>
          </div>
          <div className="sr-cb-command-area"><div><span className="sr-cb-eyebrow">AI BROWSER ASSISTANT</span><h3>What should I do on the web?</h3><p>Give the browser a clear instruction in plain language.</p></div><form onSubmit={runCommand} className="sr-cb-command-form"><textarea value={command} onChange={(e) => setCommand(e.target.value)} placeholder="Example: Open my CRM, find the newest leads, and summarize their status…" rows={3} aria-label="Browser task command"/><button type="submit" disabled={commandBusy || !command.trim()}>{commandBusy ? "Working…" : "Run task →"}</button></form><div className="sr-cb-quick-actions">{QUICK_ACTIONS.map((item) => <button type="button" key={item} onClick={() => setCommand(item)}>{item}</button>)}</div><div className="sr-cb-backend-message">ℹ {backendMessage}</div></div>
        </div>
        <aside className="sr-cb-activity-panel"><div className="sr-cb-panel-head"><div><span className="sr-cb-eyebrow">SESSION MONITOR</span><h2>Activity log</h2></div><span className="sr-cb-log-count">{activity.length}</span></div><div className="sr-cb-activity-list">{activity.map((item) => <div className="sr-cb-activity-item" key={item.id}><span className={`sr-cb-activity-mark ${item.kind || "info"}`}>{item.kind === "success" ? "✓" : item.kind === "error" ? "!" : "·"}</span><div><p>{item.message}</p><small>{item.time}</small></div></div>)}</div><div className="sr-cb-activity-foot">Recent browser events are shown here.</div></aside>
      </section>

      <section className="sr-cloud-browser-stats"><div><span>Saved links</span><strong>{loading ? "—" : bookmarks.length}</strong><small>Workspace bookmarks</small></div><div><span>Categories</span><strong>{loading ? "—" : new Set(bookmarks.map((b) => b.category || "General")).size}</strong><small>Organized collections</small></div><div><span>Recently added</span><strong>{loading ? "—" : bookmarks.filter((b) => Date.now() - new Date(b.created_at).getTime() < 7 * 86400000).length}</strong><small>In the last 7 days</small></div></section>

      <section className="sr-cloud-browser-card"><div className="sr-cloud-browser-toolbar"><div><h2>Saved websites</h2><p>Search, filter and launch your team’s links.</p></div><div className="sr-cloud-browser-tools"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search saved links…" aria-label="Search saved links"/><select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter bookmarks by category">{categories.map((item) => <option key={item} value={item}>{item === "all" ? "All categories" : item}</option>)}</select></div></div>{loading ? <div className="sr-cloud-browser-empty">Loading bookmarks…</div> : filtered.length === 0 ? <div className="sr-cloud-browser-empty"><strong>No saved links yet</strong><p>Add a website to start building your shared link library.</p></div> : <div className="sr-cloud-browser-grid">{filtered.map((bookmark) => <article className="sr-cloud-browser-link" key={bookmark.id}><div className="sr-cloud-browser-link-top"><div className="sr-cloud-browser-favicon">↗</div><span>{bookmark.category || "General"}</span><button type="button" disabled={saving} onClick={() => void deleteBookmark(bookmark)} aria-label={`Delete ${bookmark.title}`}>×</button></div><h3>{bookmark.title}</h3><p className="sr-cloud-browser-url">{bookmark.url}</p><small>Added {new Date(bookmark.created_at).toLocaleDateString()}</small><a href={bookmark.url} target="_blank" rel="noopener noreferrer">Open website ↗</a></article>)}</div>}</section>

      {showForm && <div className="sr-cloud-browser-overlay" onClick={() => setShowForm(false)}><form className="sr-cloud-browser-modal" onClick={(e) => e.stopPropagation()} onSubmit={addBookmark}><div className="sr-cloud-browser-modal-head"><div><h2>Add bookmark</h2><p>Save a website for quick access.</p></div><button type="button" onClick={() => setShowForm(false)}>×</button></div><label>Title *</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Business dashboard"/><label>Website URL *</label><input required type="text" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://example.com"/><label>Category</label><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="General, Marketing, CRM…"/><div className="sr-cloud-browser-modal-actions"><button type="button" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" disabled={saving}>{saving ? "Saving…" : "Save bookmark"}</button></div></form></div>}

      <style jsx>{`
        .sr-cb-workspace{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(260px,.8fr);gap:18px;margin:22px 0}.sr-cb-browser-panel,.sr-cb-activity-panel{min-width:0;background:var(--sr-card,#111827);border:1px solid var(--sr-border,rgba(255,255,255,.09));border-radius:18px;overflow:hidden}.sr-cb-panel-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:20px 22px;border-bottom:1px solid var(--sr-border,rgba(255,255,255,.08))}.sr-cb-panel-head h2{margin:5px 0 0;font-size:19px}.sr-cb-eyebrow{font-size:10px;letter-spacing:1.5px;color:#9b8bff;font-weight:800}.sr-cb-status,.sr-cb-log-count{font-size:12px;border-radius:30px;padding:8px 11px;background:rgba(255,255,255,.06);white-space:nowrap}.sr-cb-status-running{color:#57dfa0;background:rgba(42,204,133,.1)}.sr-cb-status-error{color:#ff9a9a}.sr-cb-session-actions button,.sr-cb-command-form button{border:0;border-radius:10px;padding:11px 15px;font-weight:700;cursor:pointer}.sr-cb-session-actions button:disabled,.sr-cb-command-form button:disabled{opacity:.55;cursor:not-allowed}.sr-cb-stop{background:rgba(255,80,80,.12);color:#ff8a8a}.sr-cb-browser-screen{margin:18px;border:1px solid rgba(255,255,255,.1);border-radius:13px;min-height:260px;background:#090d18;position:relative;overflow:hidden}.sr-cb-screen-placeholder{min-height:260px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:25px;color:#a9b2c8}.sr-cb-screen-symbol{font-size:34px;color:#9181ff;margin-bottom:12px}.sr-cb-screen-placeholder strong{color:#f3f4f9}.sr-cb-screen-placeholder p{max-width:440px;font-size:13px;line-height:1.6}.sr-cb-screen-placeholder a{color:#a89aff}.sr-cb-screenshot{display:block;width:100%;height:auto;max-height:520px;object-fit:contain}.sr-cb-screen-footer{display:flex;justify-content:space-between;gap:12px;padding:11px 15px;background:rgba(255,255,255,.035);font-size:11px;color:#9aa4bb}.sr-cb-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#778096;margin-right:7px}.sr-cb-dot.live{background:#3fdb9a;box-shadow:0 0 9px #3fdb9a}.sr-cb-command-area{padding:8px 22px 22px}.sr-cb-command-area h3{margin:6px 0;font-size:18px}.sr-cb-command-area p{font-size:13px;color:#9da7bd;margin:5px 0 14px}.sr-cb-command-form{display:flex;gap:10px;align-items:stretch}.sr-cb-command-form textarea{flex:1;min-width:0;resize:vertical;border:1px solid rgba(255,255,255,.12);border-radius:11px;background:#090d18;color:inherit;padding:13px;font:inherit;font-size:13px;outline:none}.sr-cb-command-form textarea:focus{border-color:#8270ed}.sr-cb-command-form button{background:linear-gradient(135deg,#7d65e8,#5c49c7);color:white;align-self:flex-end}.sr-cb-quick-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:12px}.sr-cb-quick-actions button{font-size:11px;color:#b9b2e8;background:rgba(125,101,232,.09);border:1px solid rgba(125,101,232,.2);border-radius:20px;padding:7px 10px;cursor:pointer}.sr-cb-backend-message{font-size:11px;color:#a4aec2;margin-top:14px;line-height:1.5}.sr-cb-activity-list{max-height:590px;overflow:auto;padding:8px 18px}.sr-cb-activity-item{display:flex;gap:11px;padding:13px 0;border-bottom:1px solid rgba(255,255,255,.06)}.sr-cb-activity-mark{width:22px;height:22px;flex:0 0 22px;border-radius:50%;display:grid;place-items:center;background:rgba(150,150,255,.12);color:#a89aff;font-size:13px}.sr-cb-activity-mark.success{color:#57dfa0;background:rgba(42,204,133,.1)}.sr-cb-activity-mark.error{color:#ff9292;background:rgba(255,80,80,.1)}.sr-cb-activity-item p{margin:1px 0 5px;font-size:12px;line-height:1.5;color:#d7dced}.sr-cb-activity-item small{font-size:10px;color:#818ba2}.sr-cb-activity-foot{padding:13px 18px;font-size:11px;color:#8791a8;border-top:1px solid rgba(255,255,255,.07)}@media(max-width:900px){.sr-cb-workspace{grid-template-columns:1fr}.sr-cb-activity-list{max-height:260px}}@media(max-width:560px){.sr-cb-panel-head{padding:16px}.sr-cb-browser-screen{margin:12px;min-height:220px}.sr-cb-screen-placeholder{min-height:220px}.sr-cb-screen-footer{flex-direction:column}.sr-cb-command-area{padding:8px 15px 18px}.sr-cb-command-form{flex-direction:column}.sr-cb-command-form button{align-self:stretch}.sr-cb-session-actions button{font-size:11px;padding:9px}.sr-cb-status{font-size:10px;padding:7px 9px}}
      `}</style>
    </main>
  );
}
