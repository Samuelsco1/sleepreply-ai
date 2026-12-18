"use client";

import { useMemo, useState } from "react";
import type React from "react";

type IconName = "Search" | "Plus" | "Users" | "MessageSquare" | "Mail" | "Phone" | "MoreHorizontal" | "ArrowUpRight" | "Filter" | "Download" | "X" | "UserRound" | "Building2" | "Tag" | "Clock" | "CheckCircle2" | "Instagram" | "Globe" | "ChevronRight" | "Edit3" | "Trash2" | "Send";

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

const Search = (props: { size?: number }) => <Icon name="Search" size={props.size} />;
const Plus = (props: { size?: number }) => <Icon name="Plus" size={props.size} />;
const Users = (props: { size?: number }) => <Icon name="Users" size={props.size} />;
const MessageSquare = (props: { size?: number }) => <Icon name="MessageSquare" size={props.size} />;
const Mail = (props: { size?: number }) => <Icon name="Mail" size={props.size} />;
const Phone = (props: { size?: number }) => <Icon name="Phone" size={props.size} />;
const MoreHorizontal = (props: { size?: number }) => <Icon name="MoreHorizontal" size={props.size} />;
const ArrowUpRight = (props: { size?: number }) => <Icon name="ArrowUpRight" size={props.size} />;
const Filter = (props: { size?: number }) => <Icon name="Filter" size={props.size} />;
const Download = (props: { size?: number }) => <Icon name="Download" size={props.size} />;
const X = (props: { size?: number }) => <Icon name="X" size={props.size} />;
const UserRound = (props: { size?: number }) => <Icon name="UserRound" size={props.size} />;
const Building2 = (props: { size?: number }) => <Icon name="Building2" size={props.size} />;
const Tag = (props: { size?: number }) => <Icon name="Tag" size={props.size} />;
const Clock = (props: { size?: number }) => <Icon name="Clock" size={props.size} />;
const CheckCircle2 = (props: { size?: number }) => <Icon name="CheckCircle2" size={props.size} />;
const Instagram = (props: { size?: number }) => <Icon name="Instagram" size={props.size} />;
const Globe = (props: { size?: number }) => <Icon name="Globe" size={props.size} />;
const ChevronRight = (props: { size?: number }) => <Icon name="ChevronRight" size={props.size} />;
const Edit3 = (props: { size?: number }) => <Icon name="Edit3" size={props.size} />;
const Trash2 = (props: { size?: number }) => <Icon name="Trash2" size={props.size} />;
const Send = (props: { size?: number }) => <Icon name="Send" size={props.size} />;

type Contact = {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  channel: "WhatsApp" | "Instagram" | "Email" | "Website";
  status: "Lead" | "Customer" | "VIP";
  tags: string[];
  lastContact: string;
  conversations: number;
  spent: number;
  avatar: string;
  notes: string;
};

const initialContacts: Contact[] = [
  {
    id: "CT-1001",
    name: "Olivia Martin",
    email: "olivia.martin@gmail.com",
    phone: "+1 (415) 555-0132",
    company: "Olivia's Studio",
    channel: "WhatsApp",
    status: "VIP",
    tags: ["High Value", "Returning"],
    lastContact: "2 min ago",
    conversations: 24,
    spent: 2450,
    avatar: "OM",
    notes: "Regular customer. Interested in premium packages and quick delivery.",
  },
  {
    id: "CT-1002",
    name: "James Wilson",
    email: "james.wilson@outlook.com",
    phone: "+1 (212) 555-0184",
    company: "Wilson Creative",
    channel: "Instagram",
    status: "Customer",
    tags: ["Returning"],
    lastContact: "18 min ago",
    conversations: 16,
    spent: 1280,
    avatar: "JW",
    notes: "Prefers communication through Instagram.",
  },
  {
    id: "CT-1003",
    name: "Sophia Chen",
    email: "sophia.chen@gmail.com",
    phone: "+1 (650) 555-0191",
    company: "Chen Digital",
    channel: "Email",
    status: "Lead",
    tags: ["Interested", "Follow-up"],
    lastContact: "1 hour ago",
    conversations: 5,
    spent: 0,
    avatar: "SC",
    notes: "Asked about pricing. Needs a follow-up regarding the business plan.",
  },
  {
    id: "CT-1004",
    name: "Daniel Thompson",
    email: "daniel.t@gmail.com",
    phone: "+1 (310) 555-0126",
    company: "Thompson Media",
    channel: "WhatsApp",
    status: "Customer",
    tags: ["Returning", "Business"],
    lastContact: "3 hours ago",
    conversations: 32,
    spent: 3200,
    avatar: "DT",
    notes: "Business customer. Usually sends multiple requests at once.",
  },
  {
    id: "CT-1005",
    name: "Emma Rodriguez",
    email: "emma.r@gmail.com",
    phone: "+1 (646) 555-0148",
    company: "Independent",
    channel: "Website",
    status: "Lead",
    tags: ["New Lead"],
    lastContact: "5 hours ago",
    conversations: 2,
    spent: 0,
    avatar: "ER",
    notes: "New website enquiry. Interested in service availability.",
  },
  {
    id: "CT-1006",
    name: "Michael Brown",
    email: "michael.brown@gmail.com",
    phone: "+1 (202) 555-0167",
    company: "Brown & Co.",
    channel: "Email",
    status: "VIP",
    tags: ["High Value", "Business"],
    lastContact: "Yesterday",
    conversations: 41,
    spent: 5680,
    avatar: "MB",
    notes: "Important business account. Keep responses professional and concise.",
  },
  {
    id: "CT-1007",
    name: "Ava Johnson",
    email: "ava.johnson@gmail.com",
    phone: "+1 (305) 555-0115",
    company: "Johnson Events",
    channel: "Instagram",
    status: "Customer",
    tags: ["Returning"],
    lastContact: "Yesterday",
    conversations: 12,
    spent: 870,
    avatar: "AJ",
    notes: "Customer from Instagram. Interested in seasonal promotions.",
  },
  {
    id: "CT-1008",
    name: "Noah Williams",
    email: "noah.williams@gmail.com",
    phone: "+1 (512) 555-0152",
    company: "Williams Agency",
    channel: "Website",
    status: "Lead",
    tags: ["Follow-up"],
    lastContact: "2 days ago",
    conversations: 3,
    spent: 0,
    avatar: "NW",
    notes: "Requested a callback to discuss available plans.",
  },
];

const channelIcons = {
  WhatsApp: MessageSquare,
  Instagram,
  Email: Mail,
  Website: Globe,
};

const avatarColors = [
  "avatar-purple",
  "avatar-blue",
  "avatar-pink",
  "avatar-green",
  "avatar-orange",
];

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>(initialContacts);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All contacts");
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showMobileDetails, setShowMobileDetails] = useState(false);
  const [menuContact, setMenuContact] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [newContact, setNewContact] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    channel: "WhatsApp" as Contact["channel"],
    status: "Lead" as Contact["status"],
  });

  const filteredContacts = useMemo(() => {
    return contacts.filter((contact) => {
      const matchesSearch =
        contact.name.toLowerCase().includes(search.toLowerCase()) ||
        contact.email.toLowerCase().includes(search.toLowerCase()) ||
        contact.company.toLowerCase().includes(search.toLowerCase()) ||
        contact.phone.includes(search);

      const matchesFilter =
        filter === "All contacts" ||
        contact.status === filter ||
        (filter === "Follow-up" && contact.tags.includes("Follow-up"));

      return matchesSearch && matchesFilter;
    });
  }, [contacts, search, filter]);

  const totalCustomers = contacts.filter(
    (contact) => contact.status === "Customer" || contact.status === "VIP"
  ).length;

  const totalLeads = contacts.filter(
    (contact) => contact.status === "Lead"
  ).length;

  const totalVip = contacts.filter(
    (contact) => contact.status === "VIP"
  ).length;

  const totalRevenue = contacts.reduce(
    (sum, contact) => sum + contact.spent,
    0
  );

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast(""), 2800);
  }

  function addContact() {
    if (!newContact.name.trim() || !newContact.email.trim()) {
      showToast("Name and email are required.");
      return;
    }

    const contact: Contact = {
      ...newContact,
      id: `CT-${Date.now().toString().slice(-6)}`,
      tags: ["New Lead"],
      lastContact: "Just now",
      conversations: 0,
      spent: 0,
      avatar: newContact.name
        .split(" ")
        .map((word) => word[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
      notes: "New contact added to your CRM.",
    };

    setContacts((prev) => [contact, ...prev]);
    setSelectedContact(contact);
    setShowAddModal(false);
    setNewContact({
      name: "",
      email: "",
      phone: "",
      company: "",
      channel: "WhatsApp",
      status: "Lead",
    });
    showToast("Contact added successfully.");
  }

  function deleteContact(contactId: string) {
    setContacts((prev) => prev.filter((contact) => contact.id !== contactId));

    if (selectedContact?.id === contactId) {
      setSelectedContact(null);
    }

    setMenuContact(null);
    showToast("Contact removed.");
  }

  function updateContactStatus(contact: Contact, status: Contact["status"]) {
    const updated = { ...contact, status };

    setContacts((prev) =>
      prev.map((item) => (item.id === contact.id ? updated : item))
    );

    setSelectedContact(updated);
    showToast(`Contact updated to ${status}.`);
  }

  function exportContacts() {
    const headers = [
      "Name",
      "Email",
      "Phone",
      "Company",
      "Channel",
      "Status",
      "Conversations",
      "Revenue",
    ];

    const rows = contacts.map((contact) => [
      contact.name,
      contact.email,
      contact.phone,
      contact.company,
      contact.channel,
      contact.status,
      contact.conversations,
      contact.spent,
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
    link.download = "sleepreply-contacts.csv";
    link.click();

    URL.revokeObjectURL(url);
    showToast("Contacts exported.");
  }

  function ChannelIcon({ channel }: { channel: Contact["channel"] }) {
    const Icon = channelIcons[channel];
    return <Icon size={15} />;
  }

  return (
    <div className="sr-contacts-page">
      <div className="sr-contacts-heading">
        <div>
          <div className="sr-page-eyebrow">
            <Users size={14} />
            CUSTOMER RELATIONSHIP MANAGEMENT
          </div>

          <h1>Contacts</h1>

          <p>
            Manage your customers, leads, and relationships in one place.
          </p>
        </div>

        <div className="sr-contacts-heading-actions">
          <button className="sr-secondary-button" onClick={exportContacts}>
            <Download size={16} />
            Export
          </button>

          <button
            className="sr-primary-button"
            onClick={() => setShowAddModal(true)}
          >
            <Plus size={17} />
            Add contact
          </button>
        </div>
      </div>

      <div className="sr-contact-stats">
        <div className="sr-contact-stat">
          <div className="sr-contact-stat-top">
            <span>Total contacts</span>
            <div className="sr-stat-icon purple">
              <Users size={18} />
            </div>
          </div>

          <strong>{contacts.length}</strong>

          <small>
            <span className="sr-stat-positive">+12%</span> from last month
          </small>
        </div>

        <div className="sr-contact-stat">
          <div className="sr-contact-stat-top">
            <span>Customers</span>
            <div className="sr-stat-icon green">
              <CheckCircle2 size={18} />
            </div>
          </div>

          <strong>{totalCustomers}</strong>

          <small>Converted contacts</small>
        </div>

        <div className="sr-contact-stat">
          <div className="sr-contact-stat-top">
            <span>Active leads</span>
            <div className="sr-stat-icon orange">
              <ArrowUpRight size={18} />
            </div>
          </div>

          <strong>{totalLeads}</strong>

          <small>Potential customers</small>
        </div>

        <div className="sr-contact-stat">
          <div className="sr-contact-stat-top">
            <span>VIP customers</span>
            <div className="sr-stat-icon pink">
              <Tag size={18} />
            </div>
          </div>

          <strong>{totalVip}</strong>

          <small>High-value relationships</small>
        </div>
      </div>

      <div className="sr-contacts-workspace">
        <div className="sr-contacts-main">
          <div className="sr-contacts-toolbar">
            <div className="sr-contacts-search">
              <Search size={17} />
              <input
                type="text"
                placeholder="Search contacts, email, company..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              {search && (
                <button onClick={() => setSearch("")} aria-label="Clear search">
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="sr-contacts-filter">
              <Filter size={15} />

              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                aria-label="Filter contacts"
              >
                <option>All contacts</option>
                <option>Customer</option>
                <option>Lead</option>
                <option>VIP</option>
                <option>Follow-up</option>
              </select>
            </div>
          </div>

          <div className="sr-contacts-table-wrap">
            <table className="sr-contacts-table">
              <thead>
                <tr>
                  <th>Contact</th>
                  <th>Channel</th>
                  <th>Status</th>
                  <th>Last contact</th>
                  <th>Conversations</th>
                  <th>Revenue</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {filteredContacts.map((contact, index) => {
                  const isSelected = selectedContact?.id === contact.id;

                  return (
                    <tr
                      key={contact.id}
                      className={isSelected ? "selected" : ""}
                      onClick={() => {
                        setSelectedContact(contact);
                        setShowMobileDetails(true);
                      }}
                    >
                      <td>
                        <div className="sr-contact-identity">
                          <div
                            className={`sr-contact-avatar ${
                              avatarColors[index % avatarColors.length]
                            }`}
                          >
                            {contact.avatar}
                          </div>

                          <div className="sr-contact-identity-info">
                            <strong>{contact.name}</strong>
                            <span>{contact.email}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="sr-contact-channel">
                          <ChannelIcon channel={contact.channel} />
                          {contact.channel}
                        </div>
                      </td>

                      <td>
                        <span
                          className={`sr-contact-status ${contact.status.toLowerCase()}`}
                        >
                          <span className="sr-status-dot" />
                          {contact.status}
                        </span>
                      </td>

                      <td>
                        <div className="sr-contact-last-contact">
                          <Clock size={14} />
                          {contact.lastContact}
                        </div>
                      </td>

                      <td>
                        <span className="sr-contact-conversation-count">
                          <MessageSquare size={14} />
                          {contact.conversations}
                        </span>
                      </td>

                      <td>
                        <strong className="sr-contact-revenue">
                          ${contact.spent.toLocaleString()}
                        </strong>
                      </td>

                      <td>
                        <div className="sr-contact-row-menu">
                          <button
                            aria-label="Contact actions"
                            onClick={(event) => {
                              event.stopPropagation();
                              setMenuContact(
                                menuContact === contact.id ? null : contact.id
                              );
                            }}
                          >
                            <MoreHorizontal size={18} />
                          </button>

                          {menuContact === contact.id && (
                            <div className="sr-contact-dropdown">
                              <button
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setSelectedContact(contact);
                                  setShowMobileDetails(true);
                                  setMenuContact(null);
                                }}
                              >
                                <UserRound size={15} />
                                View profile
                              </button>

                              <button
                                onClick={(event) => {
                                  event.stopPropagation();
                                  showToast("Edit contact is coming soon.");
                                  setMenuContact(null);
                                }}
                              >
                                <Edit3 size={15} />
                                Edit contact
                              </button>

                              <button
                                className="danger"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  deleteContact(contact.id);
                                }}
                              >
                                <Trash2 size={15} />
                                Delete contact
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredContacts.length === 0 && (
              <div className="sr-contacts-empty">
                <div>
                  <Users size={25} />
                </div>
                <h3>No contacts found</h3>
                <p>Try changing your search or filter.</p>

                <button
                  className="sr-primary-button"
                  onClick={() => {
                    setSearch("");
                    setFilter("All contacts");
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>

          <div className="sr-contacts-table-footer">
            <span>
              Showing <strong>{filteredContacts.length}</strong> of{" "}
              <strong>{contacts.length}</strong> contacts
            </span>

            <div>
              <button disabled>Previous</button>
              <button className="active">1</button>
              <button disabled>Next</button>
            </div>
          </div>
        </div>

        <aside
          className={`sr-contact-profile ${
            showMobileDetails ? "mobile-visible" : ""
          }`}
        >
          {selectedContact ? (
            <>
              <div className="sr-contact-profile-header">
                <span>CONTACT PROFILE</span>

                <button
                  className="sr-contact-profile-close"
                  onClick={() => setShowMobileDetails(false)}
                  aria-label="Close contact profile"
                >
                  <X size={18} />
                </button>

                <button
                  className="sr-contact-profile-menu"
                  onClick={() => showToast("Profile options opened.")}
                  aria-label="Profile options"
                >
                  <MoreHorizontal size={19} />
                </button>
              </div>

              <div className="sr-contact-profile-person">
                <div className="sr-contact-profile-avatar">
                  {selectedContact.avatar}
                </div>

                <h2>{selectedContact.name}</h2>
                <p>{selectedContact.company || "Independent customer"}</p>

                <span
                  className={`sr-contact-status ${selectedContact.status.toLowerCase()}`}
                >
                  <span className="sr-status-dot" />
                  {selectedContact.status}
                </span>

                <div className="sr-contact-profile-actions">
                  <button
                    onClick={() => showToast("Messaging is available from Inbox.")}
                  >
                    <MessageSquare size={16} />
                    Message
                  </button>

                  <button
                    onClick={() => showToast("Edit contact is coming soon.")}
                  >
                    <Edit3 size={16} />
                    Edit
                  </button>
                </div>
              </div>

              <div className="sr-contact-profile-section">
                <h3>Contact information</h3>

                <div className="sr-contact-info-row">
                  <Mail size={16} />
                  <div>
                    <span>Email address</span>
                    <strong>{selectedContact.email}</strong>
                  </div>
                </div>

                <div className="sr-contact-info-row">
                  <Phone size={16} />
                  <div>
                    <span>Phone number</span>
                    <strong>{selectedContact.phone || "Not provided"}</strong>
                  </div>
                </div>

                <div className="sr-contact-info-row">
                  <Building2 size={16} />
                  <div>
                    <span>Company</span>
                    <strong>
                      {selectedContact.company || "Independent customer"}
                    </strong>
                  </div>
                </div>

                <div className="sr-contact-info-row">
                  <MessageSquare size={16} />
                  <div>
                    <span>Preferred channel</span>
                    <strong>{selectedContact.channel}</strong>
                  </div>
                </div>
              </div>

              <div className="sr-contact-profile-section">
                <h3>Customer overview</h3>

                <div className="sr-contact-overview-grid">
                  <div>
                    <span>Conversations</span>
                    <strong>{selectedContact.conversations}</strong>
                  </div>

                  <div>
                    <span>Total revenue</span>
                    <strong>${selectedContact.spent.toLocaleString()}</strong>
                  </div>
                </div>
              </div>

              <div className="sr-contact-profile-section">
                <h3>Tags</h3>

                <div className="sr-contact-tags">
                  {selectedContact.tags.map((tag) => (
                    <span key={tag}>
                      <Tag size={12} />
                      {tag}
                    </span>
                  ))}

                  <button onClick={() => showToast("Tag editor coming soon.")}>
                    <Plus size={13} />
                  </button>
                </div>
              </div>

              <div className="sr-contact-profile-section">
                <h3>Internal notes</h3>

                <div className="sr-contact-notes">
                  {selectedContact.notes || "No notes added yet."}
                </div>

                <button
                  className="sr-contact-add-note"
                  onClick={() => showToast("Notes editor coming soon.")}
                >
                  <Plus size={14} />
                  Add note
                </button>
              </div>

              <div className="sr-contact-profile-section">
                <h3>Contact status</h3>

                <div className="sr-contact-status-options">
                  {(["Lead", "Customer", "VIP"] as Contact["status"][]).map(
                    (status) => (
                      <button
                        key={status}
                        className={
                          selectedContact.status === status ? "active" : ""
                        }
                        onClick={() => updateContactStatus(selectedContact, status)}
                      >
                        {status}
                        {selectedContact.status === status && (
                          <CheckCircle2 size={15} />
                        )}
                      </button>
                    )
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="sr-contact-profile-empty">
              <div>
                <UserRound size={27} />
              </div>
              <h3>Select a contact</h3>
              <p>Choose a contact to view their details and customer history.</p>
            </div>
          )}
        </aside>
      </div>

      {showAddModal && (
        <div
          className="sr-modal-overlay"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="sr-add-contact-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sr-add-contact-modal-header">
              <div>
                <span>CONTACT MANAGEMENT</span>
                <h2>Add new contact</h2>
                <p>Create a new customer or lead profile.</p>
              </div>

              <button
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="sr-add-contact-form">
              <label>
                Full name <span>*</span>
                <input
                  value={newContact.name}
                  onChange={(event) =>
                    setNewContact({ ...newContact, name: event.target.value })
                  }
                  placeholder="e.g. Alex Morgan"
                />
              </label>

              <label>
                Email address <span>*</span>
                <input
                  type="email"
                  value={newContact.email}
                  onChange={(event) =>
                    setNewContact({ ...newContact, email: event.target.value })
                  }
                  placeholder="alex@example.com"
                />
              </label>

              <label>
                Phone number
                <input
                  value={newContact.phone}
                  onChange={(event) =>
                    setNewContact({ ...newContact, phone: event.target.value })
                  }
                  placeholder="+1 555 000 0000"
                />
              </label>

              <label>
                Company
                <input
                  value={newContact.company}
                  onChange={(event) =>
                    setNewContact({ ...newContact, company: event.target.value })
                  }
                  placeholder="Company or business name"
                />
              </label>

              <div className="sr-add-contact-form-row">
                <label>
                  Preferred channel
                  <select
                    value={newContact.channel}
                    onChange={(event) =>
                      setNewContact({
                        ...newContact,
                        channel: event.target.value as Contact["channel"],
                      })
                    }
                  >
                    <option>WhatsApp</option>
                    <option>Instagram</option>
                    <option>Email</option>
                    <option>Website</option>
                  </select>
                </label>

                <label>
                  Contact status
                  <select
                    value={newContact.status}
                    onChange={(event) =>
                      setNewContact({
                        ...newContact,
                        status: event.target.value as Contact["status"],
                      })
                    }
                  >
                    <option>Lead</option>
                    <option>Customer</option>
                    <option>VIP</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="sr-add-contact-modal-footer">
              <button
                className="sr-secondary-button"
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </button>

              <button className="sr-primary-button" onClick={addContact}>
                <Plus size={16} />
                Create contact
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="sr-contacts-toast">{toast}</div>}
    </div>
  );
}