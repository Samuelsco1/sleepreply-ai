"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import "./help-support.css";

type SupportTicket = {
  id: string;
  workspace_id: string;
  user_id: string;
  subject: string;
  category: string;
  priority: string;
  message: string;
  status: string;
  created_at: string;
  updated_at?: string | null;
};

const EMPTY_FORM = {
  subject: "",
  category: "General question",
  priority: "Normal",
  message: "",
};

function safeClassName(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "default";
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

export default function HelpSupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error(authError?.message || "Please sign in to view your support requests.");
      setUserId(user.id);

      const { data: workspace, error: workspaceError } = await supabase
        .from("workspaces")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (workspaceError) throw workspaceError;
      if (!workspace) throw new Error("No workspace was found for this account.");
      setWorkspaceId(workspace.id);

      const { data, error: ticketError } = await supabase
        .from("support_tickets")
        .select("id,workspace_id,user_id,subject,category,priority,message,status,created_at,updated_at")
        .eq("workspace_id", workspace.id)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (ticketError) throw ticketError;
      setTickets((data ?? []) as SupportTicket[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load support tickets. Check the support_tickets table.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  async function submitTicket(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (!workspaceId || !userId) {
      setError("Your workspace is not ready. Refresh your support requests and try again.");
      return;
    }
    if (!form.subject.trim() || !form.message.trim()) {
      setError("Please enter a subject and describe the issue.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: insertError } = await supabase.from("support_tickets").insert({
        workspace_id: workspaceId,
        user_id: userId,
        subject: form.subject.trim(),
        category: form.category,
        priority: form.priority,
        message: form.message.trim(),
        status: "open",
      });

      if (insertError) throw insertError;
      setNotice("Support request submitted. You can follow its status below.");
      setForm(EMPTY_FORM);
      setShowForm(false);
      await loadTickets();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to submit support request. Confirm the support_tickets table and RLS policies.");
    } finally {
      setSaving(false);
    }
  }

  const openTickets = tickets.filter((t) => !["resolved", "closed"].includes((t.status || "").toLowerCase())).length;
  const resolvedTickets = tickets.filter((t) => ["resolved", "closed"].includes((t.status || "").toLowerCase())).length;

  return (
    <main className="sr-help-support-page">
      <header className="sr-help-support-header">
        <div>
          <div className="sr-help-support-breadcrumb">Dashboard <span>/ Help &amp; Support</span></div>
          <h1>Help &amp; Support</h1>
          <p>Find guidance, report a problem or submit a support request for your workspace.</p>
        </div>
        <button className="sr-help-support-primary" onClick={() => setShowForm(true)} disabled={loading || !workspaceId}>＋ Submit a ticket</button>
      </header>

      {error && <div className="sr-help-support-alert error" role="alert">{error}</div>}
      {notice && <div className="sr-help-support-alert success" role="status">{notice}</div>}

      <section className="sr-help-support-hero">
        <div className="sr-help-support-hero-icon">?</div>
        <div><strong>How can we help?</strong><p>Browse quick help topics or send our support team a detailed request.</p></div>
        <span>Support center</span>
      </section>

      <section className="sr-help-support-stats">
        <div><span>Total requests</span><strong>{loading ? "—" : tickets.length}</strong><small>Submitted from this workspace</small></div>
        <div><span>Open requests</span><strong>{loading ? "—" : openTickets}</strong><small>Awaiting resolution</small></div>
        <div><span>Resolved</span><strong>{loading ? "—" : resolvedTickets}</strong><small>Closed or resolved requests</small></div>
      </section>

      <section className="sr-help-support-topic-grid">
        <article><div className="sr-help-support-topic-icon purple">⌘</div><h2>Getting started</h2><p>Configure your business profile, AI assistant and workspace preferences.</p><small>Setup · Workspace · Profile</small></article>
        <article><div className="sr-help-support-topic-icon blue">✉</div><h2>Inbox &amp; messaging</h2><p>Learn about conversations, connected channels, replies and handover to your team.</p><small>Inbox · Channels · Replies</small></article>
        <article><div className="sr-help-support-topic-icon green">✦</div><h2>Train your AI</h2><p>Manage business knowledge and guidance so your assistant responds accurately.</p><small>Knowledge · Instructions · AI</small></article>
        <article><div className="sr-help-support-topic-icon orange">♙</div><h2>Billing &amp; plans</h2><p>Review plan features, usage and subscription questions.</p><small>Plans · Usage · Billing</small></article>
      </section>

      <section className="sr-help-support-card">
        <div className="sr-help-support-card-head"><div><h2>My support requests</h2><p>Review the requests you have submitted and their current status.</p></div><button onClick={() => void loadTickets()} disabled={loading}>↻ Refresh</button></div>
        {loading ? <div className="sr-help-support-empty">Loading support requests…</div> : tickets.length === 0 ? <div className="sr-help-support-empty"><strong>No support requests yet</strong><p>If you need help, submit a ticket and it will appear here.</p></div> :
          <div className="sr-help-support-table-wrap"><table><thead><tr><th>SUBJECT</th><th>CATEGORY</th><th>PRIORITY</th><th>STATUS</th><th>SUBMITTED</th></tr></thead><tbody>
            {tickets.map((ticket) => <tr key={ticket.id}><td><strong>{ticket.subject}</strong><small>{ticket.message.slice(0, 90)}{ticket.message.length > 90 ? "…" : ""}</small></td><td>{ticket.category}</td><td><span className={`sr-help-support-priority ${safeClassName(ticket.priority)}`}>{ticket.priority}</span></td><td><span className={`sr-help-support-status ${safeClassName(ticket.status)}`}>{ticket.status.replace(/_/g, " ")}</span></td><td>{formatDate(ticket.created_at)}</td></tr>)}
          </tbody></table></div>}
      </section>

      <section className="sr-help-support-contact"><div><strong>Still need assistance?</strong><p>Submit a support ticket with details about the issue, what you expected and any error message you received.</p></div><button onClick={() => setShowForm(true)} disabled={loading || !workspaceId}>Contact support →</button></section>

      {showForm && <div className="sr-help-support-overlay" onClick={() => !saving && setShowForm(false)}><form className="sr-help-support-modal" onClick={(e) => e.stopPropagation()} onSubmit={submitTicket}>
        <div className="sr-help-support-modal-head"><div><h2>Submit a support ticket</h2><p>Our team can use these details to understand your request.</p></div><button type="button" onClick={() => setShowForm(false)} disabled={saving} aria-label="Close form">×</button></div>
        <label htmlFor="support-subject">Subject *</label><input id="support-subject" required maxLength={160} value={form.subject} onChange={(e) => setForm({...form,subject:e.target.value})} placeholder="Briefly describe the issue"/>
        <label htmlFor="support-category">Category</label><select id="support-category" value={form.category} onChange={(e) => setForm({...form,category:e.target.value})}>{["General question","Account & login","AI assistant","Inbox & messaging","Integrations","Billing & plans","Bug report","Feature request"].map((c) => <option key={c}>{c}</option>)}</select>
        <label htmlFor="support-priority">Priority</label><select id="support-priority" value={form.priority} onChange={(e) => setForm({...form,priority:e.target.value})}>{["Low","Normal","High","Urgent"].map((p) => <option key={p}>{p}</option>)}</select>
        <label htmlFor="support-message">Describe your request *</label><textarea id="support-message" required maxLength={10000} rows={6} value={form.message} onChange={(e) => setForm({...form,message:e.target.value})} placeholder="What happened? What did you expect? Include relevant error details…"/>
        <div className="sr-help-support-modal-actions"><button type="button" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button><button type="submit" disabled={saving || loading}>{saving ? "Submitting…" : "Submit ticket"}</button></div>
      </form></div>}
    </main>
  );
}
