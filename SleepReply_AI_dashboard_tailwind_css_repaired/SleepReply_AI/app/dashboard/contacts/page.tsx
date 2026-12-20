"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type React from "react";
import "./contacts.css";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type IconName =
  | "Search" | "Plus" | "Users" | "MessageSquare" | "Mail" | "Phone"
  | "MoreHorizontal" | "ArrowUpRight" | "Filter" | "Download" | "X"
  | "UserRound" | "Building2" | "Tag" | "Clock" | "CheckCircle2"
  | "Instagram" | "Globe" | "ChevronRight" | "Edit3" | "Trash2" | "Send";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    Search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    Plus: <path d="M12 5v14M5 12h14"/>,
    Users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    MessageSquare: <><path d="M21 15a4 4 0 0 1-4 4H7l-4 2V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/></>,
    Mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    Phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 1.9L7.7 9.7a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 1.9-.6l2.8.5a2 2 0 0 1 1.7 2.6z"/>,
    MoreHorizontal: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
    ArrowUpRight: <><path d="M7 17 17 7M7 7h10v10"/></>,
    Filter: <><path d="M4 6h16M7 12h10m-7 6h4"/></>,
    Download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/></>,
    X: <path d="m18 6-12 12M6 6l12 12"/>,
    UserRound: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    Building2: <><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 21V9h6v12M7 6h2m6 0h2M7 12h2m6 0h2"/></>,
    Tag: <><path d="M20.6 13.4 11 3.8H4v7l9.6 9.6a2 2 0 0 0 2.8 0l4.2-4.2a2 2 0 0 0 0-2.8z"/><circle cx="7.5" cy="7.5" r="1"/></>,
    Clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    CheckCircle2: <><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>,
    Instagram: <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".5"/></>,
    Globe: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></>,
    ChevronRight: <path d="m9 18 6-6-6-6"/>,
    Edit3: <><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/></>,
    Trash2: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6"/><path d="M10 11v5m4-5v5"/></>,
    Send: <><path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const Search = (p: { size?: number }) => <Icon name="Search" size={p.size}/>;
const Plus = (p: { size?: number }) => <Icon name="Plus" size={p.size}/>;
const Users = (p: { size?: number }) => <Icon name="Users" size={p.size}/>;
const MessageSquare = (p: { size?: number }) => <Icon name="MessageSquare" size={p.size}/>;
const Mail = (p: { size?: number }) => <Icon name="Mail" size={p.size}/>;
const Phone = (p: { size?: number }) => <Icon name="Phone" size={p.size}/>;
const MoreHorizontal = (p: { size?: number }) => <Icon name="MoreHorizontal" size={p.size}/>;
const ArrowUpRight = (p: { size?: number }) => <Icon name="ArrowUpRight" size={p.size}/>;
const Filter = (p: { size?: number }) => <Icon name="Filter" size={p.size}/>;
const Download = (p: { size?: number }) => <Icon name="Download" size={p.size}/>;
const X = (p: { size?: number }) => <Icon name="X" size={p.size}/>;
const UserRound = (p: { size?: number }) => <Icon name="UserRound" size={p.size}/>;
const Building2 = (p: { size?: number }) => <Icon name="Building2" size={p.size}/>;
const Tag = (p: { size?: number }) => <Icon name="Tag" size={p.size}/>;
const Clock = (p: { size?: number }) => <Icon name="Clock" size={p.size}/>;
const CheckCircle2 = (p: { size?: number }) => <Icon name="CheckCircle2" size={p.size}/>;
const Instagram = (p: { size?: number }) => <Icon name="Instagram" size={p.size}/>;
const Globe = (p: { size?: number }) => <Icon name="Globe" size={p.size}/>;
const ChevronRight = (p: { size?: number }) => <Icon name="ChevronRight" size={p.size}/>;
const Edit3 = (p: { size?: number }) => <Icon name="Edit3" size={p.size}/>;
const Trash2 = (p: { size?: number }) => <Icon name="Trash2" size={p.size}/>;
const Send = (p: { size?: number }) => <Icon name="Send" size={p.size}/>;

type Channel = "WhatsApp" | "Instagram" | "Email" | "Website" | "Facebook" | "Telegram" | "Other";
type Status = "Lead" | "Customer" | "VIP";
type Contact = {
  id: string;
  workspace_id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  channel: Channel;
  status: Status;
  tags: string[];
  lastContact: string;
  conversations: number;
  spent: number;
  avatar: string;
  notes: string;
  created_at?: string;
};

const channelIcons: Record<Channel, React.ComponentType<{ size?: number }>> = {
  WhatsApp: MessageSquare, Instagram, Email: Mail, Website: Globe,
  Facebook: Users, Telegram: Send, Other: Globe,
};
const avatarColors = ["avatar-purple", "avatar-blue", "avatar-pink", "avatar-green", "avatar-orange"];
const statuses: Status[] = ["Lead", "Customer", "VIP"];

function initials(name: string) {
  return name.trim().split(/\s+/).map((part) => part[0]).filter(Boolean).join("").slice(0, 2).toUpperCase();
}
function relativeTime(value?: string | null) {
  if (!value) return "No activity yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
  return date.toLocaleDateString();
}
function normalizeContact(row: any): Contact {
  const name = row.full_name || row.name || row.display_name || "Unnamed contact";
  const rawChannel = String(row.channel || "Other");
  const channel: Channel = ["WhatsApp", "Instagram", "Email", "Website", "Facebook", "Telegram"].includes(rawChannel)
    ? rawChannel as Channel : "Other";
  const rawStatus = row.status || row.contact_status || "Lead";
  const status: Status = statuses.includes(rawStatus) ? rawStatus : "Lead";
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    name,
    email: row.email || "",
    phone: row.phone || "",
    company: row.company || "",
    channel,
    status,
    tags: Array.isArray(row.tags) ? row.tags : [],
    lastContact: relativeTime(row.last_contact_at || row.last_message_at || row.updated_at || row.created_at),
    conversations: Number(row.conversations_count ?? row.conversation_count ?? 0),
    spent: Number(row.total_spent ?? row.spent ?? 0),
    avatar: initials(name),
    notes: row.notes || "",
    created_at: row.created_at,
  };
}

export default function ContactsPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All contacts");
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showMobileDetails, setShowMobileDetails] = useState(false);
  const [menuContact, setMenuContact] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [newContact, setNewContact] = useState({
    name: "", email: "", phone: "", company: "",
    channel: "WhatsApp" as Channel, status: "Lead" as Status, notes: "",
  });

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  }, []);

  const loadContacts = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      setError("Please sign in to view your contacts.");
      setLoading(false);
      return;
    }
    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces").select("id").eq("owner_id", authData.user.id).maybeSingle();
    if (workspaceError || !workspace) {
      setError(workspaceError?.message || "Your workspace could not be found.");
      setLoading(false);
      return;
    }

    // The customers table is the source of truth. Optional CRM fields are selected
    // only if they exist in your schema; the basic fields work with the documented table.
    const { data, error: queryError } = await supabase
      .from("customers")
      .select("id,workspace_id,external_customer_id,full_name,email,phone,channel,created_at")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false })
      .limit(1000);

    if (queryError) {
      setError(queryError.message);
      setLoading(false);
      return;
    }

    const rows = (data || []).map((row) => normalizeContact({
      ...row,
      company: "",
      status: "Lead",
      tags: [],
      notes: "",
      last_contact_at: row.created_at,
      conversations_count: 0,
      total_spent: 0,
    }));
    setContacts(rows);
    setSelectedContact((current) => current ? rows.find((r) => r.id === current.id) || null : rows[0] || null);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void loadContacts(); }, [loadContacts]);

  const filteredContacts = useMemo(() => contacts.filter((contact) => {
    const term = search.toLowerCase().trim();
    const matchesSearch = !term || [contact.name, contact.email, contact.company, contact.phone]
      .some((value) => value.toLowerCase().includes(term));
    const matchesFilter = filter === "All contacts" || contact.status === filter ||
      (filter === "Follow-up" && contact.tags.includes("Follow-up"));
    return matchesSearch && matchesFilter;
  }), [contacts, search, filter]);

  const totalCustomers = contacts.filter((c) => c.status === "Customer" || c.status === "VIP").length;
  const totalLeads = contacts.filter((c) => c.status === "Lead").length;
  const totalVip = contacts.filter((c) => c.status === "VIP").length;

  async function addContact() {
    if (!newContact.name.trim()) { showToast("Please enter a contact name."); return; }
    if (!newContact.email.trim() && !newContact.phone.trim()) {
      showToast("Add an email address or phone number."); return;
    }

    setSaving(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        showToast(authError?.message || "Please sign in first.");
        return;
      }

      const { data: workspace, error: workspaceError } = await supabase
        .from("workspaces").select("id").eq("owner_id", authData.user.id).maybeSingle();
      if (!workspace || workspaceError) {
        showToast(workspaceError?.message || "Workspace not found.");
        return;
      }

      const insertPayload: Record<string, unknown> = {
        workspace_id: workspace.id,
        full_name: newContact.name.trim(),
        email: newContact.email.trim() || null,
        phone: newContact.phone.trim() || null,
        channel: newContact.channel,
        external_customer_id: `manual-${crypto.randomUUID()}`,
      };

      // Optional CRM fields are omitted because they may not exist in the customers schema.
      const { data, error: insertError } = await supabase.from("customers")
        .insert(insertPayload)
        .select("id,workspace_id,external_customer_id,full_name,email,phone,channel,created_at")
        .single();

      if (insertError || !data) {
        showToast(insertError?.message || "Could not create contact.");
        return;
      }

      const contact = normalizeContact({
        ...data, company: newContact.company, status: newContact.status,
        tags: [], notes: newContact.notes,
      });
      setContacts((prev) => [contact, ...prev]);
      setSelectedContact(contact);
      setShowAddModal(false);
      setNewContact({
        name: "", email: "", phone: "", company: "",
        channel: "WhatsApp", status: "Lead", notes: "",
      });
      showToast("Contact saved to your workspace. Optional profile fields are currently session-only.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Unexpected error while saving contact.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteContact(contactId: string) {
    if (!window.confirm("Delete this contact? This cannot be undone.")) return;
    const { error: deleteError } = await supabase.from("customers").delete().eq("id", contactId);
    if (deleteError) { showToast(deleteError.message); return; }
    setContacts((prev) => prev.filter((contact) => contact.id !== contactId));
    if (selectedContact?.id === contactId) setSelectedContact(null);
    setMenuContact(null);
    showToast("Contact deleted.");
  }

  async function updateContactStatus(contact: Contact, status: Status) {
    // Status is kept in the CRM UI until the optional contact_status column exists.
    // Do not issue a write to an unknown database column.
    const updated = { ...contact, status };
    setContacts((prev) => prev.map((item) => item.id === contact.id ? updated : item));
    setSelectedContact(updated);
    showToast("Status changed in this view. Add a contact_status column to persist it.");
  }

  function exportContacts() {
    const headers = ["Name", "Email", "Phone", "Company", "Channel", "Status", "Conversations", "Revenue", "Tags", "Notes"];
    const rows = contacts.map((c) => [c.name, c.email, c.phone, c.company, c.channel, c.status, c.conversations, c.spent, c.tags.join("; "), c.notes]);
    const csv = [headers, ...rows].map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "contacts.csv";
    link.click();
    URL.revokeObjectURL(url);
    showToast("Contacts exported.");
  }

  function ChannelIcon({ channel }: { channel: Channel }) {
    const ChannelComponent = channelIcons[channel] || Globe;
    return <ChannelComponent size={15}/>;
  }

  return (
    <div className="sr-contacts-page">
      <div className="sr-contacts-heading">
        <div>
          <div className="sr-page-eyebrow"><Users size={14}/> CUSTOMER RELATIONSHIP MANAGEMENT</div>
          <h1>Contacts</h1>
          <p>Manage your customers, leads, and relationships in one place.</p>
        </div>
        <div className="sr-contacts-heading-actions">
          <button className="sr-secondary-button" onClick={exportContacts} disabled={!contacts.length}><Download size={16}/> Export</button>
          <button className="sr-primary-button" onClick={() => setShowAddModal(true)}><Plus size={17}/> Add contact</button>
        </div>
      </div>

      <div className="sr-contact-stats">
        <div className="sr-contact-stat"><div className="sr-contact-stat-top"><span>Total contacts</span><div className="sr-stat-icon purple"><Users size={18}/></div></div><strong>{loading ? "—" : contacts.length}</strong><small>Contacts in your workspace</small></div>
        <div className="sr-contact-stat"><div className="sr-contact-stat-top"><span>Customers</span><div className="sr-stat-icon green"><CheckCircle2 size={18}/></div></div><strong>{loading ? "—" : totalCustomers}</strong><small>Marked as customers or VIP</small></div>
        <div className="sr-contact-stat"><div className="sr-contact-stat-top"><span>Active leads</span><div className="sr-stat-icon orange"><ArrowUpRight size={18}/></div></div><strong>{loading ? "—" : totalLeads}</strong><small>Potential customers</small></div>
        <div className="sr-contact-stat"><div className="sr-contact-stat-top"><span>VIP customers</span><div className="sr-stat-icon pink"><Tag size={18}/></div></div><strong>{loading ? "—" : totalVip}</strong><small>High-value relationships</small></div>
      </div>

      <div className="sr-contacts-workspace">
        <div className="sr-contacts-main">
          <div className="sr-contacts-toolbar">
            <div className="sr-contacts-search"><Search size={17}/><input type="text" placeholder="Search contacts, email, company..." value={search} onChange={(e) => setSearch(e.target.value)}/>{search && <button onClick={() => setSearch("")} aria-label="Clear search"><X size={15}/></button>}</div>
            <div className="sr-contacts-filter"><Filter size={15}/><select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter contacts"><option>All contacts</option><option>Customer</option><option>Lead</option><option>VIP</option><option>Follow-up</option></select></div>
          </div>

          <div className="sr-contacts-table-wrap">
            {error ? <div className="sr-contacts-empty"><div><Users size={25}/></div><h3>Could not load contacts</h3><p>{error}</p><button className="sr-primary-button" onClick={() => void loadContacts()}>Retry</button></div> :
              loading ? <div className="sr-contacts-empty"><div><Clock size={25}/></div><h3>Loading contacts…</h3><p>Getting your workspace contacts from Supabase.</p></div> :
              <table className="sr-contacts-table">
                <thead><tr><th>Contact</th><th>Channel</th><th>Status</th><th>Last contact</th><th>Conversations</th><th>Revenue</th><th/></tr></thead>
                <tbody>{filteredContacts.map((contact, index) => {
                  const isSelected = selectedContact?.id === contact.id;
                  return <tr key={contact.id} className={isSelected ? "selected" : ""} onClick={() => { setSelectedContact(contact); setShowMobileDetails(true); }}>
                    <td><div className="sr-contact-identity"><div className={`sr-contact-avatar ${avatarColors[index % avatarColors.length]}`}>{contact.avatar}</div><div className="sr-contact-identity-info"><strong>{contact.name}</strong><span>{contact.email || contact.phone || "No email or phone"}</span></div></div></td>
                    <td><div className="sr-contact-channel"><ChannelIcon channel={contact.channel}/>{contact.channel}</div></td>
                    <td><span className={`sr-contact-status ${contact.status.toLowerCase()}`}><span className="sr-status-dot"/>{contact.status}</span></td>
                    <td><div className="sr-contact-last-contact"><Clock size={14}/>{contact.lastContact}</div></td>
                    <td><span className="sr-contact-conversation-count"><MessageSquare size={14}/>{contact.conversations}</span></td>
                    <td><strong className="sr-contact-revenue">{contact.spent ? `$${contact.spent.toLocaleString()}` : "—"}</strong></td>
                    <td><div className="sr-contact-row-menu"><button aria-label="Contact actions" onClick={(event) => { event.stopPropagation(); setMenuContact(menuContact === contact.id ? null : contact.id); }}><MoreHorizontal size={18}/></button>{menuContact === contact.id && <div className="sr-contact-dropdown"><button onClick={(event) => { event.stopPropagation(); setSelectedContact(contact); setShowMobileDetails(true); setMenuContact(null); }}><UserRound size={15}/>View profile</button><button onClick={(event) => { event.stopPropagation(); setSelectedContact(contact); setShowMobileDetails(true); setMenuContact(null); showToast("Contact editing is not enabled yet; this opens the profile."); }}><Edit3 size={15}/>Edit contact</button><button className="danger" onClick={(event) => { event.stopPropagation(); void deleteContact(contact.id); }}><Trash2 size={15}/>Delete contact</button></div>}</div></td>
                  </tr>;
                })}</tbody>
              </table>}
            {!loading && !error && filteredContacts.length === 0 && <div className="sr-contacts-empty"><div><Users size={25}/></div><h3>{contacts.length ? "No contacts found" : "Your contacts will appear here"}</h3><p>{contacts.length ? "Try changing your search or filter." : "Add a contact or connect a messaging channel to begin collecting customer profiles."}</p><button className="sr-primary-button" onClick={() => contacts.length ? (setSearch(""), setFilter("All contacts")) : setShowAddModal(true)}>{contacts.length ? "Clear filters" : "Add your first contact"}</button></div>}
          </div>
          <div className="sr-contacts-table-footer"><span>Showing <strong>{filteredContacts.length}</strong> of <strong>{contacts.length}</strong> contacts</span><div><button disabled>Previous</button><button className="active">1</button><button disabled>Next</button></div></div>
        </div>

        <aside className={`sr-contact-profile ${showMobileDetails ? "mobile-visible" : ""}`}>
          {selectedContact ? <>
            <div className="sr-contact-profile-header"><span>CONTACT PROFILE</span><button className="sr-contact-profile-close" onClick={() => setShowMobileDetails(false)} aria-label="Close contact profile"><X size={18}/></button><button className="sr-contact-profile-menu" onClick={() => setMenuContact(menuContact === selectedContact.id ? null : selectedContact.id)} aria-label="Profile options"><MoreHorizontal size={19}/></button></div>
            <div className="sr-contact-profile-person"><div className="sr-contact-profile-avatar">{selectedContact.avatar}</div><h2>{selectedContact.name}</h2><p>{selectedContact.company || "Independent customer"}</p><span className={`sr-contact-status ${selectedContact.status.toLowerCase()}`}><span className="sr-status-dot"/>{selectedContact.status}</span><div className="sr-contact-profile-actions"><button onClick={() => selectedContact.email ? (window.location.href = `mailto:${selectedContact.email}`) : selectedContact.phone ? (window.location.href = `https://wa.me/${selectedContact.phone.replace(/\D/g, "")}`) : showToast("No email or phone is saved for this contact.")}><MessageSquare size={16}/>Message</button><button onClick={() => showToast("Contact editing is not enabled yet.")}><Edit3 size={16}/>Edit</button></div></div>
            <div className="sr-contact-profile-section"><h3>Contact information</h3><div className="sr-contact-info-row"><Mail size={16}/><div><span>Email address</span><strong>{selectedContact.email || "Not provided"}</strong></div></div><div className="sr-contact-info-row"><Phone size={16}/><div><span>Phone number</span><strong>{selectedContact.phone || "Not provided"}</strong></div></div><div className="sr-contact-info-row"><Building2 size={16}/><div><span>Company</span><strong>{selectedContact.company || "Independent customer"}</strong></div></div><div className="sr-contact-info-row"><MessageSquare size={16}/><div><span>Preferred channel</span><strong>{selectedContact.channel}</strong></div></div></div>
            <div className="sr-contact-profile-section"><h3>Customer overview</h3><div className="sr-contact-overview-grid"><div><span>Conversations</span><strong>{selectedContact.conversations}</strong></div><div><span>Total revenue</span><strong>{selectedContact.spent ? `$${selectedContact.spent.toLocaleString()}` : "—"}</strong></div></div></div>
            <div className="sr-contact-profile-section"><h3>Tags</h3><div className="sr-contact-tags">{selectedContact.tags.length ? selectedContact.tags.map((tag) => <span key={tag}><Tag size={12}/>{tag}</span>) : <small>No tags recorded</small>}</div></div>
            <div className="sr-contact-profile-section"><h3>Internal notes</h3><div className="sr-contact-notes">{selectedContact.notes || "No notes added yet."}</div><button className="sr-contact-add-note" onClick={() => showToast("Notes are not persisted in the current customers schema. Add a notes column to enable saving.")}><Plus size={14}/>Add note</button></div>
            <div className="sr-contact-profile-section"><h3>Contact status</h3><div className="sr-contact-status-options">{statuses.map((status) => <button key={status} className={selectedContact.status === status ? "active" : ""} onClick={() => void updateContactStatus(selectedContact, status)}>{status}{selectedContact.status === status && <CheckCircle2 size={15}/>}</button>)}</div></div>
          </> : <div className="sr-contact-profile-empty"><div><UserRound size={27}/></div><h3>Select a contact</h3><p>Choose a contact to view their details and customer history.</p></div>}
        </aside>
      </div>

      {showAddModal && <div className="sr-modal-overlay" onClick={() => setShowAddModal(false)}><div className="sr-add-contact-modal" onClick={(event) => event.stopPropagation()}><div className="sr-add-contact-modal-header"><div><span>CONTACT MANAGEMENT</span><h2>Add new contact</h2><p>Create a new customer or lead profile.</p></div><button onClick={() => setShowAddModal(false)} aria-label="Close modal"><X size={20}/></button></div><div className="sr-add-contact-form">
        <label>Full name <span>*</span><input value={newContact.name} onChange={(e) => setNewContact({ ...newContact, name: e.target.value })} placeholder="e.g. Alex Morgan"/></label>
        <label>Email address<input type="email" value={newContact.email} onChange={(e) => setNewContact({ ...newContact, email: e.target.value })} placeholder="alex@example.com"/></label>
        <label>Phone number<input value={newContact.phone} onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })} placeholder="+1 555 000 0000"/></label>
        <label>Company<input value={newContact.company} onChange={(e) => setNewContact({ ...newContact, company: e.target.value })} placeholder="Company or business name"/></label>
        <label>Internal notes<textarea value={newContact.notes} onChange={(e) => setNewContact({ ...newContact, notes: e.target.value })} placeholder="Optional context about this contact"/></label>
        <div className="sr-add-contact-form-row"><label>Preferred channel<select value={newContact.channel} onChange={(e) => setNewContact({ ...newContact, channel: e.target.value as Channel })}><option>WhatsApp</option><option>Instagram</option><option>Email</option><option>Website</option><option>Facebook</option><option>Telegram</option><option>Other</option></select></label><label>Contact status<select value={newContact.status} onChange={(e) => setNewContact({ ...newContact, status: e.target.value as Status })}><option>Lead</option><option>Customer</option><option>VIP</option></select></label></div>
      </div><div className="sr-add-contact-modal-footer"><button className="sr-secondary-button" onClick={() => setShowAddModal(false)}>Cancel</button><button className="sr-primary-button" onClick={() => void addContact()} disabled={saving}><Plus size={16}/>{saving ? "Saving…" : "Create contact"}</button></div></div></div>}
      {toast && <div className="sr-contacts-toast">{toast}</div>}
    </div>
  );
}
