"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import "./sales-robot.css";

type Campaign = {
  id: string;
  workspace_id: string;
  name: string;
  channel: string;
  objective: string;
  audience: string | null;
  message: string;
  status: "draft" | "scheduled" | "active" | "paused" | "completed";
  scheduled_at: string | null;
  created_at: string;
};

const CHANNELS = ["WhatsApp", "Instagram", "Facebook", "Telegram", "Email"];
const OBJECTIVES = ["Lead generation", "Sales promotion", "Product launch", "Customer re-engagement", "Announcement"];

const INITIAL_FORM = {
  name: "",
  channel: "WhatsApp",
  objective: "Lead generation",
  audience: "",
  message: "",
  status: "draft" as Campaign["status"],
  scheduled_at: "",
};

export default function SalesRobotPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [form, setForm] = useState(INITIAL_FORM);

  const loadCampaigns = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Please sign in to manage sales campaigns.");
      const { data: workspaces, error: wsError } = await supabase.from("workspaces")
        .select("id").eq("owner_id", user.id).order("created_at", { ascending: true }).limit(1);
      if (wsError) throw wsError;
      const workspace = workspaces?.[0];
      if (!workspace) throw new Error("No workspace was found for this account.");
      setWorkspaceId(workspace.id);

      const { data, error: campaignError } = await supabase.from("sales_campaigns")
        .select("id,workspace_id,name,channel,objective,audience,message,status,scheduled_at,created_at")
        .eq("workspace_id", workspace.id).order("created_at", { ascending: false });
      if (campaignError) throw campaignError;
      setCampaigns((data ?? []) as Campaign[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load campaigns. Confirm the sales_campaigns table exists.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadCampaigns(); }, [loadCampaigns]);

  const filtered = useMemo(() => campaigns.filter((c) => {
    const q = search.toLowerCase().trim();
    const match = !q || c.name.toLowerCase().includes(q) || c.channel.toLowerCase().includes(q) ||
      c.objective.toLowerCase().includes(q) || (c.audience || "").toLowerCase().includes(q);
    return match && (statusFilter === "all" || c.status === statusFilter);
  }), [campaigns, search, statusFilter]);

  const active = campaigns.filter((c) => c.status === "active").length;
  const drafts = campaigns.filter((c) => c.status === "draft").length;
  const scheduled = campaigns.filter((c) => c.status === "scheduled").length;

  function openCreate() { setEditing(null); setForm(INITIAL_FORM); setShowForm(true); }
  function openEdit(c: Campaign) {
    setEditing(c);
    setForm({ name: c.name, channel: c.channel, objective: c.objective, audience: c.audience || "",
      message: c.message, status: c.status, scheduled_at: c.scheduled_at ? c.scheduled_at.slice(0, 16) : "" });
    setShowForm(true);
  }

  async function saveCampaign(e: FormEvent) {
    e.preventDefault();
    if (!workspaceId) { setError("Workspace is not ready. Refresh the page and try again."); return; }
    if (!form.name.trim() || !form.message.trim()) { setError("Campaign name and message are required."); return; }
    if (form.scheduled_at && Number.isNaN(new Date(form.scheduled_at).getTime())) {
      setError("Enter a valid schedule date and time."); return;
    }
    if (form.status === "scheduled" && !form.scheduled_at) {
      setError("Choose a schedule date and time for a scheduled campaign."); return;
    }
    if (form.scheduled_at && new Date(form.scheduled_at).getTime() <= Date.now()) {
      setError("Choose a future schedule date and time."); return;
    }
    setSaving(true); setError(""); setNotice("");
    try {
      const supabase = createSupabaseBrowserClient();
      const payload = { workspace_id: workspaceId, name: form.name.trim(), channel: form.channel,
        objective: form.objective, audience: form.audience.trim() || null, message: form.message.trim(),
        status: form.status, scheduled_at: form.scheduled_at ? new Date(form.scheduled_at).toISOString() : null,
        updated_at: new Date().toISOString() };
      if (editing) {
        const { data, error: updateError } = await supabase.from("sales_campaigns")
          .update(payload).eq("id", editing.id).eq("workspace_id", workspaceId).select("id");
        if (updateError) throw updateError;
        if (!data?.length) throw new Error("Campaign was not updated. It may have been deleted or access may be restricted.");
      } else {
        const { error: insertError } = await supabase.from("sales_campaigns").insert(payload);
        if (insertError) throw insertError;
      }
      setShowForm(false);
      await loadCampaigns();
      setNotice(editing ? "Campaign updated." : "Campaign draft created.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save campaign. Check your sales_campaigns schema.");
    } finally { setSaving(false); }
  }

  async function updateStatus(c: Campaign, status: Campaign["status"]) {
    setSaving(true); setError(""); setNotice("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: updateError } = await supabase.from("sales_campaigns")
        .update({ status, updated_at: new Date().toISOString() }).eq("id", c.id).eq("workspace_id", workspaceId).select("id");
      if (updateError) throw updateError;
      if (!data?.length) throw new Error("Campaign status was not changed. It may have been deleted or access may be restricted.");
      await loadCampaigns();
      setNotice(`Campaign status changed to ${status}.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update campaign status."); }
    finally { setSaving(false); }
  }

  async function deleteCampaign(c: Campaign) {
    if (!window.confirm(`Delete campaign "${c.name}"?`)) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: deleteError } = await supabase.from("sales_campaigns")
        .delete().eq("id", c.id).eq("workspace_id", workspaceId).select("id");
      if (deleteError) throw deleteError;
      if (!data?.length) throw new Error("Campaign was not deleted. It may already be gone or access may be restricted.");
      await loadCampaigns();
      setNotice("Campaign deleted.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to delete campaign."); }
    finally { setSaving(false); }
  }

  return (
    <main className="sr-sales-robot-page">
      <header className="sr-sales-robot-header"><div>
        <div className="sr-sales-robot-breadcrumb">Dashboard <span>/ Ads &amp; Sales Robot</span></div>
        <h1>Ads &amp; Sales Robot</h1>
        <p>Plan customer campaigns and sales follow-ups across your connected messaging channels.</p>
      </div><button className="sr-sales-robot-primary" onClick={openCreate} disabled={loading || saving}>＋ Create campaign</button></header>

      {error && <div className="sr-sales-robot-alert error">{error}</div>}
      {notice && <div className="sr-sales-robot-alert success">{notice}</div>}

      <section className="sr-sales-robot-banner"><div className="sr-sales-robot-banner-icon">✦</div><div>
        <strong>Sales Robot workspace</strong><p>Build campaign drafts, define audiences and organize follow-up messaging. Sending, ad buying and delivery analytics require channel-specific APIs and approvals to be connected.</p>
      </div><span>Campaign planner</span></section>

      <section className="sr-sales-robot-stats">
        <div><span>Total campaigns</span><strong>{loading ? "—" : campaigns.length}</strong><small>Saved in this workspace</small></div>
        <div><span>Active campaigns</span><strong>{loading ? "—" : active}</strong><small>Marked active</small></div>
        <div><span>Draft campaigns</span><strong>{loading ? "—" : drafts}</strong><small>Ready for review</small></div>
        <div><span>Scheduled</span><strong>{loading ? "—" : scheduled}</strong><small>Planned for later</small></div>
      </section>

      <section className="sr-sales-robot-card"><div className="sr-sales-robot-toolbar"><div><h2>Campaigns</h2><p>Manage objectives, audiences, messages and status.</p></div>
        <div className="sr-sales-robot-tools"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search campaigns…" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="all">All statuses</option>{["draft","scheduled","active","paused","completed"].map((s) => <option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}</select>
        </div></div>

        {loading ? <div className="sr-sales-robot-empty">Loading campaigns…</div> : filtered.length === 0 ? <div className="sr-sales-robot-empty"><strong>No campaigns yet</strong><p>Create a campaign draft to organize your next promotion or follow-up.</p></div> :
        <div className="sr-sales-robot-table-wrap"><table><thead><tr><th>CAMPAIGN</th><th>CHANNEL</th><th>OBJECTIVE</th><th>AUDIENCE</th><th>STATUS</th><th>DATE</th><th>ACTIONS</th></tr></thead><tbody>
          {filtered.map((c) => <tr key={c.id}><td><strong>{c.name}</strong><small>{c.message.slice(0, 70)}{c.message.length > 70 ? "…" : ""}</small></td><td>{c.channel}</td><td>{c.objective}</td><td>{c.audience || "All / unspecified"}</td><td><span className={`sr-sales-robot-badge ${c.status}`}>{c.status}</span></td><td>{c.scheduled_at ? new Date(c.scheduled_at).toLocaleString() : new Date(c.created_at).toLocaleDateString()}</td><td><div className="sr-sales-robot-actions"><button onClick={() => openEdit(c)}>Edit</button>{c.status === "active" ? <button disabled={saving} onClick={() => updateStatus(c,"paused")}>Pause</button> : <button disabled={saving} onClick={() => updateStatus(c,"active")}>Set active</button>}<button className="danger" disabled={saving} onClick={() => deleteCampaign(c)}>Delete</button></div></td></tr>)}
        </tbody></table></div>}
      </section>

      <section className="sr-sales-robot-card sr-sales-robot-tips"><h2>Campaign workflow</h2><div className="sr-sales-robot-tip-grid">
        <div><b>01</b><strong>Define the objective</strong><p>Choose lead generation, a promotion, launch or customer re-engagement.</p></div>
        <div><b>02</b><strong>Set your audience</strong><p>Describe the customer group. Connect targeting to your CRM or channel tools before sending.</p></div>
        <div><b>03</b><strong>Review and activate</strong><p>Check message content, channel consent and delivery requirements before launching.</p></div>
      </div><p className="sr-sales-robot-disclaimer">Campaigns are saved as workspace records. This page does not itself purchase ads, send bulk messages or run scheduled delivery.</p></section>

      {showForm && <div className="sr-sales-robot-overlay" onClick={() => !saving && setShowForm(false)}><form className="sr-sales-robot-modal" onClick={(e) => e.stopPropagation()} onSubmit={saveCampaign}>
        <div className="sr-sales-robot-modal-head"><div><h2>{editing ? "Edit campaign" : "Create campaign"}</h2><p>Save a campaign plan for your team to review.</p></div><button type="button" onClick={() => !saving && setShowForm(false)} disabled={saving} aria-label="Close campaign form">×</button></div>
        <label>Campaign name *</label><input required value={form.name} onChange={(e) => setForm({...form,name:e.target.value})} placeholder="e.g. Holiday customer offer"/>
        <label>Channel</label><select value={form.channel} onChange={(e) => setForm({...form,channel:e.target.value})}>{CHANNELS.map((c) => <option key={c}>{c}</option>)}</select>
        <label>Objective</label><select value={form.objective} onChange={(e) => setForm({...form,objective:e.target.value})}>{OBJECTIVES.map((o) => <option key={o}>{o}</option>)}</select>
        <label>Audience</label><input value={form.audience} onChange={(e) => setForm({...form,audience:e.target.value})} placeholder="e.g. warm leads, repeat customers"/>
        <label>Message *</label><textarea required rows={5} value={form.message} onChange={(e) => setForm({...form,message:e.target.value})} placeholder="Draft your campaign message…"/>
        <label>Status</label><select value={form.status} onChange={(e) => setForm({...form,status:e.target.value as Campaign["status"]})}>{["draft","scheduled","active","paused","completed"].map((s) => <option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}</select>
        <label>Schedule date (optional)</label><input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({...form,scheduled_at:e.target.value})}/>
        <div className="sr-sales-robot-modal-actions"><button type="button" onClick={() => !saving && setShowForm(false)} disabled={saving}>Cancel</button><button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Create draft"}</button></div>
      </form></div>}
    </main>
  );
}
