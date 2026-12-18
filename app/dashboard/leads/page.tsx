```tsx
"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Filter,
  MoreHorizontal,
  ChevronRight,
  ChevronDown,
  CalendarDays,
  MessageSquare,
  Mail,
  Phone,
  Clock,
  TrendingUp,
  Target,
  Users,
  DollarSign,
  X,
  Building2,
  UserRound,
  CheckCircle2,
  ArrowUpRight,
  Send,
  Edit3,
  Trash2,
  BriefcaseBusiness,
  Sparkles,
} from "lucide-react";

type LeadStage = "New" | "Contacted" | "Qualified" | "Converted" | "Lost";

type Lead = {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  source: string;
  stage: LeadStage;
  value: number;
  probability: number;
  created: string;
  lastActivity: string;
  followUp: string;
  notes: string;
  avatar: string;
  tags: string[];
};

const stages: LeadStage[] = [
  "New",
  "Contacted",
  "Qualified",
  "Converted",
  "Lost",
];

const stageColors: Record<LeadStage, string> = {
  New: "blue",
  Contacted: "purple",
  Qualified: "orange",
  Converted: "green",
  Lost: "gray",
};

const initialLeads: Lead[] = [
  {
    id: "LD-1001",
    name: "Sophia Chen",
    email: "sophia.chen@gmail.com",
    phone: "+1 650 555 0191",
    company: "Chen Digital",
    source: "Website",
    stage: "New",
    value: 1200,
    probability: 20,
    created: "Dec 15, 2026",
    lastActivity: "12 min ago",
    followUp: "Dec 19, 2026",
    notes: "Interested in an AI assistant for customer enquiries.",
    avatar: "SC",
    tags: ["Website enquiry", "High intent"],
  },
  {
    id: "LD-1002",
    name: "James Wilson",
    email: "james.wilson@outlook.com",
    phone: "+1 212 555 0184",
    company: "Wilson Creative",
    source: "Instagram",
    stage: "New",
    value: 850,
    probability: 15,
    created: "Dec 16, 2026",
    lastActivity: "45 min ago",
    followUp: "Dec 20, 2026",
    notes: "Asked about available subscription packages.",
    avatar: "JW",
    tags: ["Social media"],
  },
  {
    id: "LD-1003",
    name: "Emma Rodriguez",
    email: "emma.r@gmail.com",
    phone: "+1 646 555 0148",
    company: "Rodriguez Events",
    source: "Website",
    stage: "Contacted",
    value: 2400,
    probability: 35,
    created: "Dec 11, 2026",
    lastActivity: "1 hour ago",
    followUp: "Dec 19, 2026",
    notes: "Responded to initial enquiry. Requested a product demonstration.",
    avatar: "ER",
    tags: ["Demo requested", "Business"],
  },
  {
    id: "LD-1004",
    name: "Daniel Thompson",
    email: "daniel.t@gmail.com",
    phone: "+1 310 555 0126",
    company: "Thompson Media",
    source: "Referral",
    stage: "Contacted",
    value: 3600,
    probability: 45,
    created: "Dec 10, 2026",
    lastActivity: "3 hours ago",
    followUp: "Dec 21, 2026",
    notes: "Discussed multi-channel automation and team access.",
    avatar: "DT",
    tags: ["Referral", "Business"],
  },
  {
    id: "LD-1005",
    name: "Michael Brown",
    email: "michael.brown@gmail.com",
    phone: "+1 202 555 0167",
    company: "Brown & Co.",
    source: "Email",
    stage: "Qualified",
    value: 5800,
    probability: 70,
    created: "Dec 08, 2026",
    lastActivity: "Yesterday",
    followUp: "Dec 19, 2026",
    notes: "Strong fit. Interested in the Pro package for his customer support team.",
    avatar: "MB",
    tags: ["High value", "Pro plan"],
  },
  {
    id: "LD-1006",
    name: "Olivia Martin",
    email: "olivia.martin@gmail.com",
    phone: "+1 415 555 0132",
    company: "Olivia's Studio",
    source: "WhatsApp",
    stage: "Qualified",
    value: 2200,
    probability: 75,
    created: "Dec 07, 2026",
    lastActivity: "Yesterday",
    followUp: "Dec 20, 2026",
    notes: "Ready to move forward after reviewing onboarding requirements.",
    avatar: "OM",
    tags: ["Ready to buy", "Premium"],
  },
  {
    id: "LD-1007",
    name: "Ava Johnson",
    email: "ava.johnson@gmail.com",
    phone: "+1 305 555 0115",
    company: "Johnson Events",
    source: "Instagram",
    stage: "Converted",
    value: 1500,
    probability: 100,
    created: "Dec 02, 2026",
    lastActivity: "Dec 14, 2026",
    followUp: "—",
    notes: "Converted to a paying customer.",
    avatar: "AJ",
    tags: ["Won", "Premium"],
  },
  {
    id: "LD-1008",
    name: "Noah Williams",
    email: "noah.williams@gmail.com",
    phone: "+1 512 555 0152",
    company: "Williams Agency",
    source: "Website",
    stage: "Lost",
    value: 900,
    probability: 0,
    created: "Nov 28, 2026",
    lastActivity: "Dec 10, 2026",
    followUp: "—",
    notes: "Decided to postpone purchasing until next quarter.",
    avatar: "NW",
    tags: ["Deferred"],
  },
];

const stageIcons: Record<LeadStage, string> = {
  New: "🔵",
  Contacted: "🟣",
  Qualified: "🟠",
  Converted: "🟢",
  Lost: "⚪",
};

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("All stages");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showMobileDetails, setShowMobileDetails] = useState(false);
  const [menuLead, setMenuLead] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [newLead, setNewLead] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    source: "Website",
    stage: "New" as LeadStage,
    value: "1000",
    followUp: "",
  });

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const matchesSearch =
        lead.name.toLowerCase().includes(search.toLowerCase()) ||
        lead.email.toLowerCase().includes(search.toLowerCase()) ||
        lead.company.toLowerCase().includes(search.toLowerCase());

      const matchesStage =
        stageFilter === "All stages" || lead.stage === stageFilter;

      return matchesSearch && matchesStage;
    });
  }, [leads, search, stageFilter]);

  const totalValue = leads.reduce((sum, lead) => sum + lead.value, 0);

  const activeLeads = leads.filter(
    (lead) => !["Converted", "Lost"].includes(lead.stage)
  );

  const wonLeads = leads.filter((lead) => lead.stage === "Converted");

  const qualifiedLeads = leads.filter((lead) => lead.stage === "Qualified");

  const weightedValue = activeLeads.reduce(
    (sum, lead) => sum + lead.value * (lead.probability / 100),
    0
  );

  const conversionRate =
    leads.length > 0
      ? Math.round((wonLeads.length / leads.length) * 100)
      : 0;

  function notify(message: string) {
    setToast(message);
    setTimeout(() => setToast(""), 3000);
  }

  function updateLeadStage(lead: Lead, stage: LeadStage) {
    const updated = {
      ...lead,
      stage,
      probability:
        stage === "Converted"
          ? 100
          : stage === "Lost"
          ? 0
          : stage === "Qualified"
          ? 70
          : stage === "Contacted"
          ? 35
          : 15,
    };

    setLeads((prev) =>
      prev.map((item) => (item.id === lead.id ? updated : item))
    );

    setSelectedLead(updated);
    notify(`Lead moved to ${stage}.`);
  }

  function addLead() {
    if (!newLead.name.trim() || !newLead.email.trim()) {
      notify("Please enter the lead's name and email.");
      return;
    }

    const lead: Lead = {
      id: `LD-${Date.now().toString().slice(-6)}`,
      name: newLead.name,
      email: newLead.email,
      phone: newLead.phone,
      company: newLead.company,
      source: newLead.source,
      stage: newLead.stage,
      value: Number(newLead.value) || 0,
      probability:
        newLead.stage === "Converted"
          ? 100
          : newLead.stage === "Lost"
          ? 0
          : newLead.stage === "Qualified"
          ? 70
          : newLead.stage === "Contacted"
          ? 35
          : 15,
      created: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }),
      lastActivity: "Just now",
      followUp: newLead.followUp || "Not scheduled",
      notes: "New lead added to your pipeline.",
      avatar: newLead.name
        .split(" ")
        .map((word) => word[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
      tags: ["New lead"],
    };

    setLeads((prev) => [lead, ...prev]);
    setSelectedLead(lead);
    setShowAddModal(false);
    setNewLead({
      name: "",
      email: "",
      phone: "",
      company: "",
      source: "Website",
      stage: "New",
      value: "1000",
      followUp: "",
    });
    notify("Lead added to your pipeline.");
  }

  function deleteLead(leadId: string) {
    setLeads((prev) => prev.filter((lead) => lead.id !== leadId));

    if (selectedLead?.id === leadId) {
      setSelectedLead(null);
    }

    setMenuLead(null);
    notify("Lead removed.");
  }

  function exportLeads() {
    const headers = [
      "Name",
      "Email",
      "Company",
      "Source",
      "Stage",
      "Deal Value",
      "Probability",
      "Follow Up",
    ];

    const rows = leads.map((lead) => [
      lead.name,
      lead.email,
      lead.company,
      lead.source,
      lead.stage,
      lead.value,
      lead.probability,
      lead.followUp,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sleepreply-leads.csv";
    link.click();
    URL.revokeObjectURL(url);

    notify("Leads exported successfully.");
  }

  return (
    <div className="sr-leads-page">
      <div className="sr-leads-heading">
        <div>
          <div className="sr-page-eyebrow">
            <Target size={14} />
            SALES & CUSTOMER ACQUISITION
          </div>

          <h1>Leads & Pipeline</h1>

          <p>
            Track opportunities, nurture prospects, and turn conversations
            into customers.
          </p>
        </div>

        <div className="sr-leads-heading-actions">
          <button className="sr-secondary-button" onClick={exportLeads}>
            <ArrowUpRight size={16} />
            Export
          </button>

          <button
            className="sr-primary-button"
            onClick={() => setShowAddModal(true)}
          >
            <Plus size={17} />
            Add lead
          </button>
        </div>
      </div>

      <div className="sr-leads-stats">
        <div className="sr-lead-stat-card">
          <div className="sr-lead-stat-top">
            <span>Total pipeline value</span>
            <div className="sr-stat-icon purple">
              <DollarSign size={18} />
            </div>
          </div>

          <strong>${totalValue.toLocaleString()}</strong>

          <small>
            <TrendingUp size={13} />
            All tracked opportunities
          </small>
        </div>

        <div className="sr-lead-stat-card">
          <div className="sr-lead-stat-top">
            <span>Active opportunities</span>
            <div className="sr-stat-icon blue">
              <BriefcaseBusiness size={18} />
            </div>
          </div>

          <strong>{activeLeads.length}</strong>

          <small>Leads in progress</small>
        </div>

        <div className="sr-lead-stat-card">
          <div className="sr-lead-stat-top">
            <span>Weighted forecast</span>
            <div className="sr-stat-icon orange">
              <Target size={18} />
            </div>
          </div>

          <strong>${Math.round(weightedValue).toLocaleString()}</strong>

          <small>Probability-adjusted value</small>
        </div>

        <div className="sr-lead-stat-card">
          <div className="sr-lead-stat-top">
            <span>Conversion rate</span>
            <div className="sr-stat-icon green">
              <CheckCircle2 size={18} />
            </div>
          </div>

          <strong>{conversionRate}%</strong>

          <small>{wonLeads.length} converted leads</small>
        </div>
      </div>

      <div className="sr-leads-toolbar">
        <div className="sr-leads-search">
          <Search size={17} />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search leads, companies, or emails..."
          />

          {search && (
            <button onClick={() => setSearch("")} aria-label="Clear search">
              <X size={15} />
            </button>
          )}
        </div>

        <div className="sr-leads-filter">
          <Filter size={15} />

          <select
            value={stageFilter}
            onChange={(event) => setStageFilter(event.target.value)}
            aria-label="Filter by pipeline stage"
          >
            <option>All stages</option>
            {stages.map((stage) => (
              <option key={stage}>{stage}</option>
            ))}
          </select>
        </div>

        <div className="sr-leads-toolbar-summary">
          <Users size={15} />
          {filteredLeads.length} leads
        </div>
      </div>

      <div className="sr-leads-board">
        {stages.map((stage) => {
          const stageLeads = filteredLeads.filter(
            (lead) => lead.stage === stage
          );

          const columnValue = stageLeads.reduce(
            (sum, lead) => sum + lead.value,
            0
          );

          return (
            <div className="sr-leads-column" key={stage}>
              <div className="sr-leads-column-header">
                <div className="sr-leads-column-title">
                  <span
                    className={`sr-leads-stage-dot ${stageColors[stage]}`}
                  />

                  <h3>{stage}</h3>

                  <span className="sr-leads-stage-count">
                    {stageLeads.length}
                  </span>
                </div>

                <button
                  onClick={() => {
                    setNewLead({ ...newLead, stage });
                    setShowAddModal(true);
                  }}
                  aria-label={`Add lead to ${stage}`}
                >
                  <Plus size={16} />
                </button>
              </div>

              <div className="sr-leads-column-value">
                ${columnValue.toLocaleString()}{" "}
                <span>pipeline value</span>
              </div>

              <div className="sr-leads-cards">
                {stageLeads.map((lead) => (
                  <article
                    key={lead.id}
                    className={`sr-lead-card ${
                      selectedLead?.id === lead.id ? "selected" : ""
                    }`}
                    onClick={() => {
                      setSelectedLead(lead);
                      setShowMobileDetails(true);
                    }}
                  >
                    <div className="sr-lead-card-top">
                      <span className={`sr-lead-card-id ${stageColors[stage]}`}>
                        {lead.id}
                      </span>

                      <div className="sr-lead-card-menu">
                        <button
                          aria-label="Lead options"
                          onClick={(event) => {
                            event.stopPropagation();
                            setMenuLead(
                              menuLead === lead.id ? null : lead.id
                            );
                          }}
                        >
                          <MoreHorizontal size={17} />
                        </button>

                        {menuLead === lead.id && (
                          <div className="sr-lead-dropdown">
                            <button
                              onClick={(event) => {
                                event.stopPropagation();
                                setSelectedLead(lead);
                                setShowMobileDetails(true);
                                setMenuLead(null);
                              }}
                            >
                              <UserRound size={14} />
                              View details
                            </button>

                            <button
                              onClick={(event) => {
                                event.stopPropagation();
                                notify("Lead editing is coming soon.");
                                setMenuLead(null);
                              }}
                            >
                              <Edit3 size={14} />
                              Edit lead
                            </button>

                            <button
                              className="danger"
                              onClick={(event) => {
                                event.stopPropagation();
                                deleteLead(lead.id);
                              }}
                            >
                              <Trash2 size={14} />
                              Delete lead
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="sr-lead-card-person">
                      <div className="sr-lead-avatar">
                        {lead.avatar}
                      </div>

                      <div>
                        <h4>{lead.name}</h4>
                        <p>{lead.company || "Independent"}</p>
                      </div>
                    </div>

                    <div className="sr-lead-card-tags">
                      {lead.tags.slice(0, 2).map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>

                    <div className="sr-lead-card-value-row">
                      <span>Deal value</span>
                      <strong>${lead.value.toLocaleString()}</strong>
                    </div>

                    <div className="sr-lead-card-probability">
                      <div>
                        <span>Win probability</span>
                        <strong>{lead.probability}%</strong>
                      </div>

                      <div className="sr-lead-probability-track">
                        <span style={{ width: `${lead.probability}%` }} />
                      </div>
                    </div>

                    <div className="sr-lead-card-footer">
                      <div>
                        <Clock size={13} />
                        {lead.lastActivity}
                      </div>

                      <div className="sr-lead-source">
                        {lead.source}
                      </div>
                    </div>

                    <div className="sr-lead-card-quick-actions">
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          notify(`Email action for ${lead.name} is a demo.`);
                        }}
                      >
                        <Mail size={14} />
                        Email
                      </button>

                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          notify(`Message action for ${lead.name} is a demo.`);
                        }}
                      >
                        <MessageSquare size={14} />
                        Message
                      </button>
                    </div>
                  </article>
                ))}

                {stageLeads.length === 0 && (
                  <div className="sr-leads-column-empty">
                    <div>
                      <Plus size={17} />
                    </div>

                    <p>No leads in this stage</p>
                  </div>
                )}

                <button
                  className="sr-leads-add-card"
                  onClick={() => {
                    setNewLead({ ...newLead, stage });
                    setShowAddModal(true);
                  }}
                >
                  <Plus size={15} />
                  Add lead
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div
        className={`sr-lead-details-panel ${
          showMobileDetails ? "mobile-visible" : ""
        }`}
      >
        {selectedLead ? (
          <>
            <div className="sr-lead-details-header">
              <span>LEAD DETAILS</span>

              <button
                className="sr-lead-details-close"
                onClick={() => setShowMobileDetails(false)}
                aria-label="Close lead details"
              >
                <X size={18} />
              </button>

              <button
                onClick={() => notify("Lead options opened.")}
                aria-label="More options"
              >
                <MoreHorizontal size={18} />
              </button>
            </div>

            <div className="sr-lead-details-person">
              <div className="sr-lead-details-avatar">
                {selectedLead.avatar}
              </div>

              <h2>{selectedLead.name}</h2>
              <p>{selectedLead.company || "Independent"}</p>

              <span
                className={`sr-lead-stage-pill ${stageColors[selectedLead.stage]}`}
              >
                {selectedLead.stage}
              </span>

              <div className="sr-lead-details-actions">
                <button
                  onClick={() =>
                    notify("Messaging is available from your Inbox.")
                  }
                >
                  <MessageSquare size={15} />
                  Message
                </button>

                <button
                  onClick={() => notify("Email action is a demo.")}
                >
                  <Mail size={15} />
                  Email
                </button>
              </div>
            </div>

            <div className="sr-lead-details-section">
              <h3>Lead information</h3>

              <div className="sr-lead-info-row">
                <Mail size={15} />
                <div>
                  <span>Email address</span>
                  <strong>{selectedLead.email}</strong>
                </div>
              </div>

              <div className="sr-lead-info-row">
                <Phone size={15} />
                <div>
                  <span>Phone number</span>
                  <strong>{selectedLead.phone || "Not provided"}</strong>
                </div>
              </div>

              <div className="sr-lead-info-row">
                <Building2 size={15} />
                <div>
                  <span>Company</span>
                  <strong>{selectedLead.company || "Independent"}</strong>
                </div>
              </div>

              <div className="sr-lead-info-row">
                <ArrowUpRight size={15} />
                <div>
                  <span>Lead source</span>
                  <strong>{selectedLead.source}</strong>
                </div>
              </div>

              <div className="sr-lead-info-row">
                <CalendarDays size={15} />
                <div>
                  <span>Date created</span>
                  <strong>{selectedLead.created}</strong>
                </div>
              </div>
            </div>

            <div className="sr-lead-details-section">
              <h3>Opportunity</h3>

              <div className="sr-lead-opportunity-card">
                <span>Estimated deal value</span>
                <strong>${selectedLead.value.toLocaleString()}</strong>

                <div className="sr-lead-opportunity-probability">
                  <span>Win probability</span>
                  <strong>{selectedLead.probability}%</strong>
                </div>

                <div className="sr-lead-probability-track">
                  <span style={{ width: `${selectedLead.probability}%` }} />
                </div>
              </div>
            </div>

            <div className="sr-lead-details-section">
              <h3>Follow-up</h3>

              <div className="sr-lead-followup-card">
                <div>
                  <CalendarDays size={16} />
                </div>

                <section>
                  <span>Next follow-up</span>
                  <strong>{selectedLead.followUp}</strong>
                </section>

                <button
                  onClick={() => notify("Follow-up editor coming soon.")}
                >
                  <Edit3 size={14} />
                </button>
              </div>
            </div>

            <div className="sr-lead-details-section">
              <h3>Notes</h3>

              <div className="sr-lead-notes">
                {selectedLead.notes || "No notes added yet."}
              </div>

              <button
                className="sr-lead-add-note"
                onClick={() => notify("Notes editor coming soon.")}
              >
                <Plus size={14} />
                Add note
              </button>
            </div>

            <div className="sr-lead-details-section">
              <h3>Move lead to</h3>

              <div className="sr-lead-stage-actions">
                {stages.map((stage) => (
                  <button
                    key={stage}
                    className={
                      selectedLead.stage === stage
                        ? "active"
                        : ""
                    }
                    onClick={() => updateLeadStage(selectedLead, stage)}
                  >
                    <span
                      className={`sr-leads-stage-dot ${stageColors[stage]}`}
                    />
                    {stage}

                    {selectedLead.stage === stage && (
                      <CheckCircle2 size={14} />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="sr-lead-details-empty">
            <div>
              <Target size={26} />
            </div>

            <h3>Select a lead</h3>
            <p>Choose a lead card to view its opportunity and contact details.</p>
          </div>
        )}
      </div>

      {showAddModal && (
        <div
          className="sr-modal-overlay"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="sr-add-lead-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sr-add-lead-modal-header">
              <div>
                <span>SALES PIPELINE</span>
                <h2>Add new lead</h2>
                <p>Create a prospect and track the opportunity.</p>
              </div>

              <button
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="sr-add-lead-form">
              <label>
                Full name <span>*</span>
                <input
                  value={newLead.name}
                  onChange={(event) =>
                    setNewLead({ ...newLead, name: event.target.value })
                  }
                  placeholder="e.g. Alex Morgan"
                />
              </label>

              <label>
                Email address <span>*</span>
                <input
                  type="email"
                  value={newLead.email}
                  onChange={(event) =>
                    setNewLead({ ...newLead, email: event.target.value })
                  }
                  placeholder="alex@example.com"
                />
              </label>

              <label>
                Phone number
                <input
                  value={newLead.phone}
                  onChange={(event) =>
                    setNewLead({ ...newLead, phone: event.target.value })
                  }
                  placeholder="+1 555 000 0000"
                />
              </label>

              <label>
                Company
                <input
                  value={newLead.company}
                  onChange={(event) =>
                    setNewLead({ ...newLead, company: event.target.value })
                  }
                  placeholder="Company or business name"
                />
              </label>

              <div className="sr-add-lead-form-row">
                <label>
                  Lead source
                  <select
                    value={newLead.source}
                    onChange={(event) =>
                      setNewLead({ ...newLead, source: event.target.value })
                    }
                  >
                    <option>Website</option>
                    <option>WhatsApp</option>
                    <option>Instagram</option>
                    <option>Email</option>
                    <option>Referral</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Pipeline stage
                  <select
                    value={newLead.stage}
                    onChange={(event) =>
                      setNewLead({
                        ...newLead,
                        stage: event.target.value as LeadStage,
                      })
                    }
                  >
                    {stages.map((stage) => (
                      <option key={stage}>{stage}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="sr-add-lead-form-row">
                <label>
                  Deal value ($)
                  <input
                    type="number"
                    min="0"
                    value={newLead.value}
                    onChange={(event) =>
                      setNewLead({ ...newLead, value: event.target.value })
                    }
                    placeholder="1000"
                  />
                </label>

                <label>
                  Follow-up date
                  <input
                    type="date"
                    value={newLead.followUp}
                    onChange={(event) =>
                      setNewLead({ ...newLead, followUp: event.target.value })
                    }
                  />
                </label>
              </div>
            </div>

            <div className="sr-add-lead-modal-footer">
              <button
                className="sr-secondary-button"
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </button>

              <button className="sr-primary-button" onClick={addLead}>
                <Plus size={16} />
                Create lead
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="sr-leads-toast">{toast}</div>}
    </div>
  );
}