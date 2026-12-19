"use client";

import { useCallback, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import "./team.css";

type Workspace = {
  id: string;
  name: string | null;
};

type TeamMember = {
  id: string;
  workspace_id: string;
  user_id: string | null;
  email: string;
  full_name: string | null;
  role: "owner" | "admin" | "agent" | "viewer";
  status: "active" | "pending" | "suspended";
  created_at: string;
};

const ROLES = [
  {
    id: "admin",
    name: "Administrator",
    description: "Manage workspace settings, integrations, automation and team.",
  },
  {
    id: "agent",
    name: "Support Agent",
    description: "Manage inbox conversations and customer support.",
  },
  {
    id: "viewer",
    name: "Viewer",
    description: "View dashboard information without managing settings.",
  },
];

function getInitials(name?: string | null, email?: string | null) {
  const value = name?.trim();

  if (value) {
    return value
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase();
  }

  return email?.[0]?.toUpperCase() || "U";
}

function formatDate(date?: string | null) {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function TeamPage() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<
    "admin" | "agent" | "viewer"
  >("agent");

  const [currentUserId, setCurrentUserId] = useState("");
  const [currentUserRole, setCurrentUserRole] = useState("owner");

  const loadTeam = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const supabase = createSupabaseBrowserClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please sign in to manage your team.");
      }

      setCurrentUserId(user.id);

      const { data: ws, error: wsError } = await supabase
        .from("workspaces")
        .select("id,name")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (wsError) throw wsError;

      if (!ws) {
        setWorkspace(null);
        setMembers([]);
        return;
      }

      setWorkspace(ws);

      const { data, error: membersError } = await supabase
        .from("workspace_members")
        .select(
          "id,workspace_id,user_id,email,full_name,role,status,created_at"
        )
        .eq("workspace_id", ws.id)
        .order("created_at", { ascending: true });

      if (membersError) {
        throw membersError;
      }

      const team = (data ?? []) as TeamMember[];

      setMembers(team);

      const me = team.find((member) => member.user_id === user.id);

      setCurrentUserRole(me?.role || "owner");
    } catch (err) {
      console.error("Team load error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load team members."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  const canManageTeam =
    currentUserRole === "owner" || currentUserRole === "admin";

  const activeCount = members.filter(
    (member) => member.status === "active"
  ).length;

  const pendingCount = members.filter(
    (member) => member.status === "pending"
  ).length;

  const filteredMembers = members.filter((member) => {
    const matchesSearch =
      member.email.toLowerCase().includes(search.toLowerCase()) ||
      (member.full_name || "")
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" ||
      member.status === filter ||
      member.role === filter;

    return matchesSearch && matchesFilter;
  });

  async function inviteMember() {
    if (!workspace) return;

    const email = inviteEmail.trim().toLowerCase();

    if (!email || !email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const supabase = createSupabaseBrowserClient();

      const { error: insertError } = await supabase
        .from("workspace_members")
        .insert({
          workspace_id: workspace.id,
          email,
          role: inviteRole,
          status: "pending",
          invited_by: currentUserId,
        });

      if (insertError) throw insertError;

      setNotice(
        `Team invitation record created for ${email}. An actual invitation email requires a configured invitation service.`
      );

      setInviteEmail("");
      setShowInvite(false);

      await loadTeam();
    } catch (err) {
      console.error("Team invite error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to add team member."
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateMemberRole(
    member: TeamMember,
    role: TeamMember["role"]
  ) {
    if (!workspace || !canManageTeam) return;

    if (member.role === "owner") {
      setError("The workspace owner role cannot be changed here.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const supabase = createSupabaseBrowserClient();

      const { error: updateError } = await supabase
        .from("workspace_members")
        .update({ role })
        .eq("id", member.id)
        .eq("workspace_id", workspace.id);

      if (updateError) throw updateError;

      setNotice(`Updated ${member.email}'s role.`);
      await loadTeam();
    } catch (err) {
      console.error("Role update error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update member role."
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateMemberStatus(
    member: TeamMember,
    status: TeamMember["status"]
  ) {
    if (!workspace || !canManageTeam) return;

    if (member.role === "owner") {
      setError("The workspace owner cannot be suspended here.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const supabase = createSupabaseBrowserClient();

      const { error: updateError } = await supabase
        .from("workspace_members")
        .update({ status })
        .eq("id", member.id)
        .eq("workspace_id", workspace.id);

      if (updateError) throw updateError;

      setNotice(
        status === "suspended"
          ? `Suspended ${member.email}.`
          : `Activated ${member.email}.`
      );

      await loadTeam();
    } catch (err) {
      console.error("Member status update error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update member status."
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeMember(member: TeamMember) {
    if (!workspace || !canManageTeam) return;

    if (member.role === "owner") {
      setError("The workspace owner cannot be removed.");
      return;
    }

    const confirmed = window.confirm(
      `Remove ${member.email} from this workspace?`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const supabase = createSupabaseBrowserClient();

      const { error: deleteError } = await supabase
        .from("workspace_members")
        .delete()
        .eq("id", member.id)
        .eq("workspace_id", workspace.id);

      if (deleteError) throw deleteError;

      setNotice(`${member.email} has been removed from the workspace.`);
      await loadTeam();
    } catch (err) {
      console.error("Member removal error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to remove team member."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="team-page sr-team-page">
      <style jsx>{`
        .team-page {
          min-height: 100vh;
          padding: 34px;
          background: #f7f8fc;
          color: #17182b;
          font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont,
            "Segoe UI", sans-serif;
        }

        .shell {
          max-width: 1320px;
          margin: 0 auto;
        }

        .heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 20px;
          margin-bottom: 30px;
        }

        .breadcrumb {
          color: #85869a;
          font-size: 13px;
          margin-bottom: 12px;
        }

        .breadcrumb span {
          color: #6d55df;
          font-weight: 650;
        }

        h1 {
          font-size: 31px;
          letter-spacing: -1px;
          font-weight: 750;
          margin: 0;
        }

        .subtitle {
          font-size: 14px;
          color: #77798e;
          line-height: 1.7;
          margin-top: 9px;
        }

        .primary-button {
          background: #6d55df;
          border: none;
          color: white;
          padding: 12px 17px;
          border-radius: 11px;
          font-weight: 650;
          font-size: 13px;
          cursor: pointer;
        }

        .primary-button:hover {
          background: #5b43ca;
        }

        .primary-button:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 28px;
        }

        .stat {
          background: white;
          border: 1px solid #ececf4;
          border-radius: 17px;
          padding: 23px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
        }

        .stat-label {
          font-size: 13px;
          color: #85869a;
          margin-bottom: 11px;
        }

        .stat-number {
          font-size: 29px;
          font-weight: 750;
          letter-spacing: -0.8px;
        }

        .stat-icon {
          width: 47px;
          height: 47px;
          display: grid;
          place-items: center;
          background: #efecff;
          color: #6d55df;
          border-radius: 14px;
          font-size: 20px;
        }

        .content-card {
          background: white;
          border: 1px solid #ececf4;
          border-radius: 18px;
          padding: 25px;
          box-shadow: 0 3px 15px rgba(32, 30, 72, 0.025);
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 20px;
        }

        h2 {
          font-size: 20px;
          font-weight: 750;
          margin: 0;
          letter-spacing: -0.5px;
        }

        .section-description {
          font-size: 13px;
          color: #85869a;
          margin-top: 7px;
        }

        .toolbar {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 20px;
        }

        .search {
          flex: 1;
          min-width: 200px;
          padding: 12px 15px;
          border: 1px solid #e6e6f0;
          border-radius: 11px;
          background: #fff;
          outline: none;
          font-size: 13px;
        }

        .search:focus {
          border-color: #8c78e8;
          box-shadow: 0 0 0 3px #efecff;
        }

        .filter {
          border: 1px solid #e6e6f0;
          border-radius: 11px;
          padding: 12px 15px;
          background: white;
          font-size: 13px;
          color: #4c4b62;
        }

        .table-wrap {
          overflow-x: auto;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          min-width: 760px;
        }

        th {
          text-align: left;
          font-size: 12px;
          color: #85869a;
          font-weight: 600;
          padding: 14px 12px;
          background: #fafaff;
        }

        td {
          padding: 17px 12px;
          border-bottom: 1px solid #f0f0f5;
          font-size: 13px;
          color: #4c4b62;
        }

        .member {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .avatar {
          width: 42px;
          height: 42px;
          border-radius: 13px;
          background: #efecff;
          color: #6d55df;
          display: grid;
          place-items: center;
          font-weight: 750;
          font-size: 13px;
          flex-shrink: 0;
        }

        .member-name {
          color: #34334a;
          font-weight: 650;
          margin-bottom: 5px;
        }

        .member-email {
          color: #85869a;
          font-size: 12px;
          overflow-wrap: anywhere;
        }

        .badge {
          display: inline-block;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 650;
        }

        .badge-active {
          color: #16834f;
          background: #e9f8ef;
        }

        .badge-pending {
          color: #a36c12;
          background: #fff5df;
        }

        .badge-suspended {
          color: #a52d2d;
          background: #fff0f0;
        }

        .role-select {
          border: 1px solid #e6e6f0;
          border-radius: 9px;
          padding: 8px 10px;
          background: white;
          font-size: 12px;
          color: #4c4b62;
        }

        .action-button {
          border: 1px solid #e6e6f0;
          background: white;
          border-radius: 9px;
          padding: 8px 10px;
          font-size: 12px;
          cursor: pointer;
          color: #4c4b62;
          margin-right: 5px;
          margin-bottom: 5px;
        }

        .danger {
          color: #b33333;
          border-color: #f4d9d9;
        }

        .empty {
          padding: 45px 20px;
          text-align: center;
          color: #85869a;
          font-size: 13px;
        }

        .notice,
        .error {
          border-radius: 12px;
          padding: 15px 17px;
          margin-bottom: 20px;
          font-size: 13px;
          line-height: 1.7;
        }

        .notice {
          background: #f0edff;
          border: 1px solid #e0d9ff;
          color: #5847b2;
        }

        .error {
          background: #fff0f0;
          border: 1px solid #ffd6d6;
          color: #a52d2d;
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(20, 20, 45, 0.45);
          backdrop-filter: blur(4px);
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 20px;
          z-index: 100;
        }

        .modal {
          width: 100%;
          max-width: 480px;
          background: white;
          border-radius: 20px;
          padding: 27px;
          box-shadow: 0 25px 70px rgba(20, 20, 45, 0.2);
        }

        .modal h2 {
          font-size: 22px;
        }

        .modal-description {
          color: #85869a;
          font-size: 13px;
          line-height: 1.7;
          margin: 10px 0 24px;
        }

        .form-label {
          display: block;
          font-size: 12px;
          font-weight: 650;
          color: #4c4b62;
          margin-bottom: 9px;
        }

        .form-input {
          width: 100%;
          padding: 12px 14px;
          border: 1px solid #e6e6f0;
          border-radius: 11px;
          outline: none;
          margin-bottom: 20px;
          font-size: 13px;
          background: white;
          color: #34334a;
        }

        .form-input:focus {
          border-color: #8c78e8;
          box-shadow: 0 0 0 3px #efecff;
        }

        .modal-actions {
          display: flex;
          gap: 12px;
          margin-top: 25px;
        }

        .secondary-button {
          flex: 1;
          border: 1px solid #e6e6f0;
          background: white;
          border-radius: 11px;
          padding: 12px;
          font-size: 13px;
          cursor: pointer;
        }

        .modal-actions .primary-button {
          flex: 1;
        }

        .permissions-note {
          background: #f7f6ff;
          color: #6d55df;
          border-radius: 11px;
          padding: 13px;
          font-size: 12px;
          line-height: 1.7;
        }

        @media (max-width: 800px) {
          .team-page {
            padding: 25px 18px;
          }

          .stats {
            grid-template-columns: 1fr;
            gap: 12px;
          }
        }

        @media (max-width: 600px) {
          .team-page {
            padding: 20px 14px;
          }

          .heading {
            flex-direction: column;
          }

          h1 {
            font-size: 26px;
          }

          .content-card {
            padding: 17px;
          }

          .section-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .primary-button {
            width: 100%;
          }

          .modal {
            padding: 22px;
          }
        }
      `}</style>

      <div className="shell">
        <div className="heading">
          <div>
            <div className="breadcrumb">
              Dashboard / <span>Team Members</span>
            </div>

            <h1>Team Members</h1>

            <p className="subtitle">
              Manage your workspace team, member roles and access.
            </p>
          </div>

          {canManageTeam && (
            <button
              className="primary-button"
              onClick={() => setShowInvite(true)}
            >
              + Add team member
            </button>
          )}
        </div>

        {notice && <div className="notice">{notice}</div>}

        {error && <div className="error">{error}</div>}

        <div className="stats">
          <div className="stat">
            <div>
              <div className="stat-label">Total team members</div>
              <div className="stat-number">
                {loading ? "—" : members.length}
              </div>
            </div>
            <div className="stat-icon">♙</div>
          </div>

          <div className="stat">
            <div>
              <div className="stat-label">Active members</div>
              <div className="stat-number">
                {loading ? "—" : activeCount}
              </div>
            </div>
            <div
              className="stat-icon"
              style={{ background: "#E7F8EF", color: "#159B63" }}
            >
              ✓
            </div>
          </div>

          <div className="stat">
            <div>
              <div className="stat-label">Pending invitations</div>
              <div className="stat-number">
                {loading ? "—" : pendingCount}
              </div>
            </div>
            <div
              className="stat-icon"
              style={{ background: "#FFF4DF", color: "#B77C19" }}
            >
              ✉
            </div>
          </div>
        </div>

        <div className="content-card">
          <div className="section-heading">
            <div>
              <h2>Workspace members</h2>
              <div className="section-description">
                {workspace?.name || "Your SleepReply AI workspace"}
              </div>
            </div>
          </div>

          <div className="toolbar">
            <input
              className="search"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              className="filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">All members</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
              <option value="owner">Owner</option>
              <option value="admin">Administrator</option>
              <option value="agent">Support Agent</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>

          {loading ? (
            <div className="empty">Loading team members...</div>
          ) : filteredMembers.length === 0 ? (
            <div className="empty">
              <h3>No team members found</h3>
              <p>Try changing your search or filter.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>MEMBER</th>
                    <th>ROLE</th>
                    <th>STATUS</th>
                    <th>JOINED</th>
                    {canManageTeam && <th>ACTIONS</th>}
                  </tr>
                </thead>

                <tbody>
                  {filteredMembers.map((member) => (
                    <tr key={member.id}>
                      <td>
                        <div className="member">
                          <div className="avatar">
                            {getInitials(
                              member.full_name,
                              member.email
                            )}
                          </div>

                          <div>
                            <div className="member-name">
                              {member.full_name ||
                                member.email.split("@")[0]}
                              {member.user_id === currentUserId && (
                                <span
                                  style={{
                                    color: "#85869a",
                                    fontWeight: 500,
                                  }}
                                >
                                  {" "}
                                  (You)
                                </span>
                              )}
                            </div>

                            <div className="member-email">
                              {member.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td>
                        {canManageTeam && member.role !== "owner" ? (
                          <select
                            className="role-select"
                            value={member.role}
                            disabled={saving}
                            onChange={(e) =>
                              updateMemberRole(
                                member,
                                e.target.value as TeamMember["role"]
                              )
                            }
                          >
                            {ROLES.map((role) => (
                              <option key={role.id} value={role.id}>
                                {role.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          member.role.charAt(0).toUpperCase() +
                          member.role.slice(1)
                        )}
                      </td>

                      <td>
                        <span
                          className={`badge badge-${member.status}`}
                        >
                          {member.status.charAt(0).toUpperCase() +
                            member.status.slice(1)}
                        </span>
                      </td>

                      <td>{formatDate(member.created_at)}</td>

                      {canManageTeam && (
                        <td>
                          {member.role !== "owner" && (
                            <>
                              {member.status === "suspended" ? (
                                <button
                                  className="action-button"
                                  disabled={saving}
                                  onClick={() =>
                                    updateMemberStatus(member, "active")
                                  }
                                >
                                  Activate
                                </button>
                              ) : (
                                <button
                                  className="action-button"
                                  disabled={saving}
                                  onClick={() =>
                                    updateMemberStatus(
                                      member,
                                      "suspended"
                                    )
                                  }
                                >
                                  Suspend
                                </button>
                              )}

                              <button
                                className="action-button danger"
                                disabled={saving}
                                onClick={() => removeMember(member)}
                              >
                                Remove
                              </button>
                            </>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="content-card" style={{ marginTop: 25 }}>
          <div className="section-heading">
            <div>
              <h2>Role permissions</h2>
              <div className="section-description">
                Understand what each team role is intended to access.
              </div>
            </div>
          </div>

          {ROLES.map((role) => (
            <div
              key={role.id}
              style={{
                padding: "17px 0",
                borderBottom: "1px solid #f0f0f5",
              }}
            >
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  marginBottom: 7,
                }}
              >
                {role.name}
              </div>

              <div
                style={{
                  fontSize: 13,
                  color: "#77798e",
                  lineHeight: 1.7,
                }}
              >
                {role.description}
              </div>
            </div>
          ))}
        </div>
      </div>

      {showInvite && (
        <div
          className="modal-overlay"
          onClick={() => setShowInvite(false)}
        >
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Add team member</h2>

            <p className="modal-description">
              Add a teammate to your SleepReply AI workspace and assign
              their role.
            </p>

            <label className="form-label">Email address</label>

            <input
              className="form-input"
              type="email"
              placeholder="teammate@example.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
            />

            <label className="form-label">Team role</label>

            <select
              className="form-input"
              value={inviteRole}
              onChange={(e) =>
                setInviteRole(
                  e.target.value as "admin" | "agent" | "viewer"
                )
              }
            >
              {ROLES.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>

            <div className="permissions-note">
              <strong>Invitation note</strong>
              This creates a pending team membership record. A real
              invitation email and account acceptance flow still need
              to be connected.
            </div>

            <div className="modal-actions">
              <button
                className="secondary-button"
                onClick={() => setShowInvite(false)}
              >
                Cancel
              </button>

              <button
                className="primary-button"
                disabled={saving}
                onClick={inviteMember}
              >
                {saving ? "Adding..." : "Add member"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}