"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import "./leads.css";
import {
  Search, Plus, Filter, MoreHorizontal, CalendarDays, MessageSquare, Mail,
  Phone, Clock, TrendingUp, Target, Users, DollarSign, X, Building2,
  UserRound, CheckCircle2, ArrowUpRight, Edit3, Trash2, BriefcaseBusiness,
  Download, RefreshCw, Loader2, AlertCircle, Save,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

/*
 * Leads & Pipeline
 * Preserves the sr-leads Kanban, details drawer, stats, tags, quick actions,
 * export and modal layout. Uses persistent workspace-scoped Supabase records.
 */

type LeadStage = "New" | "Contacted" | "Qualified" | "Converted" | "Lost";
type Lead = {
  id: string;
  workspace_id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  source: string;
  stage: LeadStage;
  value: number;
  probability: number;
  created_at: string;
  updated_at: string;
  follow_up: string | null;
  notes: string | null;
  tags: string[] | null;
};
type LeadDraft = {
  name: string;
  email: string;
  phone: string;
  company: string;
  source: string;
  stage: LeadStage;
  value: string;
  followUp: string;
  notes: string;
  tags: string;
};

const stages: LeadStage[] = ["New", "Contacted", "Qualified", "Converted", "Lost"];
const stageColors: Record<LeadStage, string> = {
  New: "blue", Contacted: "purple", Qualified: "orange", Converted: "green", Lost: "gray",
};
const stageProbability: Record<LeadStage, number> = {
  New: 15, Contacted: 35, Qualified: 70, Converted: 100, Lost: 0,
};
const sourceOptions = ["Website", "WhatsApp", "Instagram", "Facebook", "Email", "Referral", "Telegram", "Other"];
const blankDraft: LeadDraft = {
  name: "", email: "", phone: "", company: "", source: "Website", stage: "New",
  value: "1000", followUp: "", notes: "", tags: "New lead",
};

const usd = (value: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(value || 0));
const initials = (name: string) =>
  name.trim().split(/\s+/).filter(Boolean).map((word) => word[0]).join("").slice(0, 2).toUpperCase() || "L";
const prettyDate = (dateValue: string | null | undefined) => {
  if (!dateValue) return "Not scheduled";
  const date = new Date(dateValue.length === 10 ? `${dateValue}T00:00:00` : dateValue);
  return Number.isNaN(date.getTime()) ? dateValue : date.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
};
const relativeActivity = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently updated";
  const mins = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)} hours ago`;
  if (mins < 2880) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

export default function LeadsPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyLead, setBusyLead] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("All stages");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [showMobileDetails, setShowMobileDetails] = useState(false);
  const [menuLead, setMenuLead] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [draft, setDraft] = useState<LeadDraft>(blankDraft);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }, []);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!auth.user) throw new Error("Please sign in to access your leads.");
      const { data: workspaces, error: workspaceError } = await supabase
        .from("workspaces")
        .select("id")
        .eq("owner_id", auth.user.id)
        .order("created_at", { ascending: true })
        .limit(1);
      if (workspaceError) throw workspaceError;
      const workspace = workspaces?.[0] ?? null;
      if (!workspace) throw new Error("Your workspace was not found. Complete workspace setup and reload this page.");
      setWorkspaceId(workspace.id);

      const { data, error: queryError } = await supabase.from("leads")
        .select("id,workspace_id,name,email,phone,company,source,stage,value,probability,created_at,updated_at,follow_up,notes,tags")
        .eq("workspace_id", workspace.id).order("created_at", { ascending: false }).limit(1000);
      if (queryError) throw queryError;
      const records = (data ?? []) as Lead[];
      setLeads(records);
      setSelectedLead((current) => current ? records.find((lead) => lead.id === current.id) ?? null : records[0] ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load leads from Supabase.");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => { void loadLeads(); }, [loadLeads]);

  const filteredLeads = useMemo(() => {
    const term = search.toLowerCase().trim();
    return leads.filter((lead) => {
      const searchFields = [lead.name, lead.email, lead.company ?? "", lead.phone ?? "", lead.source, ...(lead.tags ?? [])];
      const matchesText = !term || searchFields.some((field) => field.toLowerCase().includes(term));
      const matchesStage = stageFilter === "All stages" || lead.stage === stageFilter;
      return matchesText && matchesStage;
    });
  }, [leads, search, stageFilter]);

  const activeLeads = leads.filter((lead) => lead.stage !== "Converted" && lead.stage !== "Lost");
  const wonLeads = leads.filter((lead) => lead.stage === "Converted");
  const totalValue = activeLeads.reduce((sum, lead) => sum + Number(lead.value || 0), 0);
  const weightedValue = activeLeads.reduce((sum, lead) => sum + Number(lead.value || 0) * Number(lead.probability || 0) / 100, 0);
  const conversionRate = leads.length ? Math.round(wonLeads.length / leads.length * 100) : 0;

  function openAdd(stage: LeadStage = "New") {
    setEditingLead(null);
    setDraft({ ...blankDraft, stage });
    setShowModal(true);
  }
  function openEdit(lead: Lead) {
    setEditingLead(lead);
    setDraft({
      name: lead.name, email: lead.email, phone: lead.phone ?? "", company: lead.company ?? "",
      source: lead.source || "Other", stage: lead.stage, value: String(lead.value ?? 0),
      followUp: lead.follow_up ?? "", notes: lead.notes ?? "", tags: (lead.tags ?? []).join(", "),
    });
    setShowModal(true);
    setMenuLead(null);
  }

  async function saveLead(event: FormEvent) {
    event.preventDefault();
    if (!workspaceId) return notify("Workspace not ready. Refresh and try again.");
    if (!draft.name.trim() || !draft.email.trim()) return notify("Name and email are required.");
    const payload = {
      workspace_id: workspaceId,
      name: draft.name.trim(),
      email: draft.email.trim().toLowerCase(),
      phone: draft.phone.trim() || null,
      company: draft.company.trim() || null,
      source: draft.source,
      stage: draft.stage,
      value: Math.max(0, Number(draft.value) || 0),
      probability: stageProbability[draft.stage],
      follow_up: draft.followUp || null,
      notes: draft.notes.trim() || null,
      tags: draft.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      updated_at: new Date().toISOString(),
    };
    setSaving(true);
    try {
      const result = editingLead
        ? await supabase.from("leads").update(payload).eq("id", editingLead.id).eq("workspace_id", workspaceId).select().single()
        : await supabase.from("leads").insert(payload).select().single();
      if (result.error) throw result.error;
      const saved = result.data as Lead;
      setLeads((current) => editingLead ? current.map((lead) => lead.id === saved.id ? saved : lead) : [saved, ...current]);
      setSelectedLead(saved);
      setShowModal(false);
      setDraft(blankDraft);
      notify(editingLead ? "Lead updated and saved." : "Lead created and saved.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not save this lead.");
    } finally {
      setSaving(false);
    }
  }

  async function updateLeadStage(lead: Lead, stage: LeadStage) {
    if (lead.stage === stage || !workspaceId) return;
    setBusyLead(lead.id);
    const { data, error: updateError } = await supabase.from("leads")
      .update({ stage, probability: stageProbability[stage], updated_at: new Date().toISOString() })
      .eq("id", lead.id).eq("workspace_id", workspaceId).select().single();
    setBusyLead(null);
    if (updateError) return notify(updateError.message);
    const updated = data as Lead;
    setLeads((current) => current.map((item) => item.id === updated.id ? updated : item));
    setSelectedLead(updated);
    notify(`Lead moved to ${stage} and saved.`);
  }

  async function deleteLead(lead: Lead) {
    if (!window.confirm(`Delete ${lead.name} from your pipeline? This cannot be undone.`)) return;
    setBusyLead(lead.id);
    const { data: deletedLead, error: deleteError } = await supabase
      .from("leads")
      .delete()
      .eq("id", lead.id)
      .eq("workspace_id", workspaceId)
      .select("id")
      .maybeSingle();
    setBusyLead(null);
    if (deleteError) return notify(deleteError.message);
    if (!deletedLead) return notify("Lead was not deleted. It may already be removed or you may not have permission.");
    setLeads((current) => current.filter((item) => item.id !== lead.id));
    if (selectedLead?.id === lead.id) setSelectedLead(null);
    setMenuLead(null);
    notify("Lead deleted from your workspace.");
  }

  function exportLeads() {
    const headers = ["Name", "Email", "Phone", "Company", "Source", "Stage", "Deal Value USD", "Probability", "Created", "Last Updated", "Follow Up", "Notes", "Tags"];
    const rows = leads.map((lead) => [lead.name, lead.email, lead.phone ?? "", lead.company ?? "", lead.source, lead.stage, lead.value, lead.probability, lead.created_at, lead.updated_at, lead.follow_up ?? "", lead.notes ?? "", (lead.tags ?? []).join("; ")]);
    const csv = [headers, ...rows].map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "workspace-leads.csv"; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Your leads CSV export has been downloaded.");
  }

  return (
    <div className="sr-leads-page">
      <div className="sr-leads-heading">
        <div>
          <div className="sr-page-eyebrow"><Target size={14}/> SALES & CUSTOMER ACQUISITION</div>
          <h1>Leads & Pipeline</h1>
          <p>Track opportunities, nurture prospects, and turn conversations into customers.</p>
        </div>
        <div className="sr-leads-heading-actions">
          <button className="sr-secondary-button" onClick={exportLeads} disabled={!leads.length}><Download size={16}/> Export</button>
          <button className="sr-secondary-button" onClick={() => void loadLeads()} disabled={loading}><RefreshCw size={16}/> Refresh</button>
          <button className="sr-primary-button" onClick={() => openAdd()}><Plus size={17}/> Add lead</button>
        </div>
      </div>

      {error && <div className="sr-leads-error"><AlertCircle size={18}/><span>{error}</span><button onClick={() => void loadLeads()}>Retry</button></div>}

      <div className="sr-leads-stats">
        <div className="sr-lead-stat-card"><div className="sr-lead-stat-top"><span>Active pipeline value</span><div className="sr-stat-icon purple"><DollarSign size={18}/></div></div><strong>{usd(totalValue)}</strong><small><TrendingUp size={13}/> Open opportunities only</small></div>
        <div className="sr-lead-stat-card"><div className="sr-lead-stat-top"><span>Active opportunities</span><div className="sr-stat-icon blue"><BriefcaseBusiness size={18}/></div></div><strong>{activeLeads.length}</strong><small>Leads in progress</small></div>
        <div className="sr-lead-stat-card"><div className="sr-lead-stat-top"><span>Weighted forecast</span><div className="sr-stat-icon orange"><Target size={18}/></div></div><strong>{usd(Math.round(weightedValue))}</strong><small>Probability-adjusted value</small></div>
        <div className="sr-lead-stat-card"><div className="sr-lead-stat-top"><span>Conversion rate</span><div className="sr-stat-icon green"><CheckCircle2 size={18}/></div></div><strong>{conversionRate}%</strong><small>{wonLeads.length} converted · {leads.length} total leads</small></div>
      </div>

      <div className="sr-leads-toolbar">
        <div className="sr-leads-search"><Search size={17}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search leads, companies, emails, or phone..."/>{search && <button onClick={() => setSearch("")} aria-label="Clear search"><X size={15}/></button>}</div>
        <div className="sr-leads-filter"><Filter size={15}/><select value={stageFilter} onChange={(event) => setStageFilter(event.target.value)} aria-label="Filter by pipeline stage"><option>All stages</option>{stages.map((stage) => <option key={stage}>{stage}</option>)}</select></div>
        <div className="sr-leads-toolbar-summary"><Users size={15}/>{filteredLeads.length} leads</div>
      </div>

      {loading ? <div className="sr-leads-loading"><Loader2 size={24} className="animate-spin"/>Loading your workspace leads…</div> : (
        <div className="sr-leads-board">
          {stages.map((stage) => {
            const stageLeads = filteredLeads.filter((lead) => lead.stage === stage);
            const columnValue = stageLeads.reduce((sum, lead) => sum + Number(lead.value || 0), 0);
            return (
              <div className="sr-leads-column" key={stage}>
                <div className="sr-leads-column-header"><div className="sr-leads-column-title"><span className={`sr-leads-stage-dot ${stageColors[stage]}`}/><h3>{stage}</h3><span className="sr-leads-stage-count">{stageLeads.length}</span></div><button onClick={() => openAdd(stage)} aria-label={`Add lead to ${stage}`}><Plus size={16}/></button></div>
                <div className="sr-leads-column-value">{usd(columnValue)} <span>pipeline value</span></div>
                <div className="sr-leads-cards">
                  {stageLeads.map((lead) => (
                    <article key={lead.id} className={`sr-lead-card ${selectedLead?.id === lead.id ? "selected" : ""}`} onClick={() => { setSelectedLead(lead); setShowMobileDetails(true); }}>
                      <div className="sr-lead-card-top"><span className={`sr-lead-card-id ${stageColors[stage]}`}>{lead.id.slice(0, 8).toUpperCase()}</span><div className="sr-lead-card-menu"><button aria-label="Lead options" onClick={(event) => { event.stopPropagation(); setMenuLead(menuLead === lead.id ? null : lead.id); }}><MoreHorizontal size={17}/></button>{menuLead === lead.id && <div className="sr-lead-dropdown">
                        <button onClick={(event) => { event.stopPropagation(); setSelectedLead(lead); setShowMobileDetails(true); setMenuLead(null); }}><UserRound size={14}/>View details</button>
                        <button onClick={(event) => { event.stopPropagation(); openEdit(lead); }}><Edit3 size={14}/>Edit lead</button>
                        <button className="danger" disabled={busyLead === lead.id} onClick={(event) => { event.stopPropagation(); void deleteLead(lead); }}><Trash2 size={14}/>Delete lead</button>
                      </div>}</div></div>
                      <div className="sr-lead-card-person"><div className="sr-lead-avatar">{initials(lead.name)}</div><div><h4>{lead.name}</h4><p>{lead.company || "Independent"}</p></div></div>
                      <div className="sr-lead-card-tags">{(lead.tags ?? []).slice(0, 2).map((tag) => <span key={tag}>{tag}</span>)}{!(lead.tags ?? []).length && <span>{lead.source || "Lead"}</span>}</div>
                      <div className="sr-lead-card-value-row"><span>Deal value</span><strong>{usd(Number(lead.value || 0))}</strong></div>
                      <div className="sr-lead-card-probability"><div><span>Win probability</span><strong>{lead.probability}%</strong></div><div className="sr-lead-probability-track"><span style={{width:`${Math.min(100,Math.max(0,lead.probability))}%`}}/></div></div>
                      <div className="sr-lead-card-footer"><div><Clock size={13}/>{relativeActivity(lead.updated_at || lead.created_at)}</div><div className="sr-lead-source">{lead.source}</div></div>
                      <div className="sr-lead-card-quick-actions"><a href={`mailto:${lead.email}`} onClick={(event) => event.stopPropagation()}><Mail size={14}/>Email</a>{lead.phone && <a href={`tel:${lead.phone}`} onClick={(event) => event.stopPropagation()}><Phone size={14}/>Call</a>}<button onClick={(event) => {event.stopPropagation();setSelectedLead(lead);setShowMobileDetails(true);}}><MessageSquare size={14}/>Details</button></div>
                    </article>
                  ))}
                  {stageLeads.length === 0 && <div className="sr-leads-column-empty"><div><Plus size={17}/></div><p>{search || stageFilter !== "All stages" ? "No matching leads" : "No leads in this stage"}</p></div>}
                  <button className="sr-leads-add-card" onClick={() => openAdd(stage)}><Plus size={15}/>Add lead</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className={`sr-lead-details-panel ${showMobileDetails ? "mobile-visible" : ""}`}>
        {selectedLead ? <>
          <div className="sr-lead-details-header"><span>LEAD DETAILS</span><button className="sr-lead-details-close" onClick={() => setShowMobileDetails(false)} aria-label="Close lead details"><X size={18}/></button><button onClick={() => openEdit(selectedLead)} aria-label="Edit lead"><Edit3 size={17}/></button><button onClick={() => setMenuLead(menuLead === selectedLead.id ? null : selectedLead.id)} aria-label="More lead actions"><MoreHorizontal size={17}/></button>{menuLead === selectedLead.id && <div className="sr-lead-dropdown"><button onClick={() => openEdit(selectedLead)}><Edit3 size={14}/>Edit lead</button><button className="danger" onClick={() => void deleteLead(selectedLead)}><Trash2 size={14}/>Delete lead</button></div>}</div>
          <div className="sr-lead-details-person"><div className="sr-lead-details-avatar">{initials(selectedLead.name)}</div><h2>{selectedLead.name}</h2><p>{selectedLead.company || "Independent"}</p><span className={`sr-lead-stage-pill ${stageColors[selectedLead.stage]}`}>{selectedLead.stage}</span><div className="sr-lead-details-actions"><a href={`mailto:${selectedLead.email}`}><Mail size={15}/>Email</a>{selectedLead.phone && <a href={`tel:${selectedLead.phone}`}><Phone size={15}/>Call</a>}<a href="/dashboard/inbox"><MessageSquare size={15}/>Inbox</a></div></div>
          <div className="sr-lead-details-section"><h3>Lead information</h3><InfoRow icon={<Mail size={15}/>} label="Email address" value={selectedLead.email}/><InfoRow icon={<Phone size={15}/>} label="Phone number" value={selectedLead.phone || "Not provided"}/><InfoRow icon={<Building2 size={15}/>} label="Company" value={selectedLead.company || "Independent"}/><InfoRow icon={<ArrowUpRight size={15}/>} label="Lead source" value={selectedLead.source}/><InfoRow icon={<CalendarDays size={15}/>} label="Date created" value={prettyDate(selectedLead.created_at)}/></div>
          <div className="sr-lead-details-section"><h3>Opportunity</h3><div className="sr-lead-opportunity-card"><span>Estimated deal value</span><strong>{usd(Number(selectedLead.value || 0))}</strong><div className="sr-lead-opportunity-probability"><span>Win probability</span><strong>{selectedLead.probability}%</strong></div><div className="sr-lead-probability-track"><span style={{width:`${selectedLead.probability}%`}}/></div></div></div>
          <div className="sr-lead-details-section"><h3>Follow-up</h3><div className="sr-lead-followup-card"><div><CalendarDays size={16}/></div><section><span>Next follow-up</span><strong>{prettyDate(selectedLead.follow_up)}</strong></section><button onClick={() => openEdit(selectedLead)}><Edit3 size={14}/></button></div></div>
          <div className="sr-lead-details-section"><h3>Notes</h3><div className="sr-lead-notes">{selectedLead.notes || "No notes added yet."}</div><button className="sr-lead-add-note" onClick={() => openEdit(selectedLead)}><Plus size={14}/>Edit notes</button></div>
          <div className="sr-lead-details-section"><h3>Tags</h3><div className="sr-lead-card-tags">{(selectedLead.tags ?? []).map((tag) => <span key={tag}>{tag}</span>)}{!(selectedLead.tags ?? []).length && <span>No tags</span>}</div></div>
          <div className="sr-lead-details-section"><h3>Move lead to</h3><div className="sr-lead-stage-actions">{stages.map((stage) => <button key={stage} disabled={busyLead === selectedLead.id} className={selectedLead.stage === stage ? "active" : ""} onClick={() => void updateLeadStage(selectedLead, stage)}><span className={`sr-leads-stage-dot ${stageColors[stage]}`}/>{stage}{selectedLead.stage === stage && <CheckCircle2 size={14}/>}{busyLead === selectedLead.id && <Loader2 size={13} className="animate-spin"/>}</button>)}</div></div>
        </> : <div className="sr-lead-details-empty"><div><Target size={26}/></div><h3>Select a lead</h3><p>Choose a lead card to view its opportunity and contact details.</p></div>}
      </div>

      {showModal && <div className="sr-modal-overlay" onClick={() => !saving && setShowModal(false)}><form className="sr-add-lead-modal" onClick={(event) => event.stopPropagation()} onSubmit={saveLead}>
        <div className="sr-add-lead-modal-header"><div><span>SALES PIPELINE</span><h2>{editingLead ? "Edit lead" : "Add new lead"}</h2><p>{editingLead ? "Update the prospect and opportunity details." : "Create a prospect and track the opportunity."}</p></div><button type="button" disabled={saving} onClick={() => setShowModal(false)} aria-label="Close modal"><X size={20}/></button></div>
        <div className="sr-add-lead-form">
          <label>Full name <span>*</span><input required value={draft.name} onChange={(event) => setDraft({...draft,name:event.target.value})} placeholder="e.g. Alex Morgan"/></label>
          <label>Email address <span>*</span><input required type="email" value={draft.email} onChange={(event) => setDraft({...draft,email:event.target.value})} placeholder="alex@example.com"/></label>
          <label>Phone number<input value={draft.phone} onChange={(event) => setDraft({...draft,phone:event.target.value})} placeholder="+1 555 000 0000"/></label>
          <label>Company<input value={draft.company} onChange={(event) => setDraft({...draft,company:event.target.value})} placeholder="Company or business name"/></label>
          <div className="sr-add-lead-form-row"><label>Lead source<select value={draft.source} onChange={(event) => setDraft({...draft,source:event.target.value})}>{sourceOptions.map((source) => <option key={source}>{source}</option>)}</select></label><label>Pipeline stage<select value={draft.stage} onChange={(event) => setDraft({...draft,stage:event.target.value as LeadStage})}>{stages.map((stage) => <option key={stage}>{stage}</option>)}</select></label></div>
          <div className="sr-add-lead-form-row"><label>Deal value (USD)<input type="number" min="0" step="0.01" value={draft.value} onChange={(event) => setDraft({...draft,value:event.target.value})}/></label><label>Follow-up date<input type="date" value={draft.followUp} onChange={(event) => setDraft({...draft,followUp:event.target.value})}/></label></div>
          <label>Tags <small>Separate with commas</small><input value={draft.tags} onChange={(event) => setDraft({...draft,tags:event.target.value})} placeholder="High intent, Demo requested"/></label>
          <label>Notes<textarea rows={4} value={draft.notes} onChange={(event) => setDraft({...draft,notes:event.target.value})} placeholder="Context, customer needs, discussion history, and next steps…"/></label>
        </div>
        <div className="sr-add-lead-modal-footer"><button type="button" className="sr-secondary-button" disabled={saving} onClick={() => setShowModal(false)}>Cancel</button><button disabled={saving} className="sr-primary-button">{saving ? <Loader2 size={16} className="animate-spin"/> : editingLead ? <Save size={16}/> : <Plus size={16}/>} {saving ? "Saving…" : editingLead ? "Save changes" : "Create lead"}</button></div>
      </form></div>}

      {toast && <div className="sr-leads-toast">{toast}</div>}
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <div className="sr-lead-info-row">{icon}<div><span>{label}</span><strong>{value}</strong></div></div>;
}
