"use client";

import React, { useMemo, useState } from "react";

type AutomationRule = {
  id: number;
  name: string;
  description: string;
  trigger: string;
  action: string;
  channel: string;
  active: boolean;
  runs: number;
  category: "Support" | "Sales" | "Engagement";
};

function MiniIcon({ name, size = 18 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  const paths: Record<string, React.ReactNode> = {
    sparkles: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z"/></>,
    zap: <path d="m13 2-9 12h7l-1 8 10-13h-7l0-7Z"/>,
    message: <><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.1A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8 11h8M8 15h5"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    check: <><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/></>,
    arrow: <><path d="M7 17 17 7M8 7h9v9"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
    play: <path d="m8 5 12 7-12 7V5Z"/>,
    pause: <><path d="M8 5h3v14H8zM15 5h3v14h-3z"/></>,
    bot: <><rect x="4" y="7" width="16" height="13" rx="3"/><path d="M12 3v4M8 12h.01M16 12h.01M8 16h8"/></>,
    filter: <><path d="M4 5h16M7 12h10M10 19h4"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
  };
  return <svg {...common}>{paths[name] || paths.sparkles}</svg>;
}

const starterRules: AutomationRule[] = [
  { id: 1, name: "Instant welcome message", description: "Greet new customers as soon as they start a conversation.", trigger: "New conversation", action: "Send welcome message", channel: "All channels", active: true, runs: 1248, category: "Engagement" },
  { id: 2, name: "After-hours assistant", description: "Let customers know you are away and capture their request.", trigger: "Outside business hours", action: "Send away message", channel: "All channels", active: true, runs: 586, category: "Support" },
  { id: 3, name: "Capture qualified leads", description: "Ask for contact details when a customer shows buying intent.", trigger: "Lead intent detected", action: "Collect lead information", channel: "Website chat", active: true, runs: 342, category: "Sales" },
  { id: 4, name: "Follow up unanswered chats", description: "Send a gentle follow-up if a customer stops replying.", trigger: "No reply for 2 hours", action: "Send follow-up", channel: "WhatsApp", active: false, runs: 96, category: "Sales" },
  { id: 5, name: "Route urgent requests", description: "Flag urgent messages and notify a human teammate.", trigger: "Urgent intent detected", action: "Assign to support team", channel: "All channels", active: true, runs: 178, category: "Support" },
  { id: 6, name: "Ask for feedback", description: "Request a quick rating after a conversation is resolved.", trigger: "Conversation resolved", action: "Send satisfaction survey", channel: "All channels", active: false, runs: 74, category: "Engagement" },
];

export default function AutomationPage() {
  const [rules, setRules] = useState(starterRules);
  const [filter, setFilter] = useState("All automations");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [toast, setToast] = useState("");
  const [newName, setNewName] = useState("");
  const [newTrigger, setNewTrigger] = useState("New conversation");
  const [newAction, setNewAction] = useState("Send welcome message");
  const [universalAutoReply, setUniversalAutoReply] = useState(true);
  const [replyMode, setReplyMode] = useState("Full auto-reply");
  const [humanHandoff, setHumanHandoff] = useState(true);
  const [businessGrounding, setBusinessGrounding] = useState(true);
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [safeReplyOnly, setSafeReplyOnly] = useState(true);

  const visibleRules = useMemo(() => rules.filter((rule) => {
    const matchesFilter = filter === "All automations" || (filter === "Active" ? rule.active : !rule.active);
    const matchesSearch = `${rule.name} ${rule.description} ${rule.trigger} ${rule.action}`.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  }), [rules, filter, search]);

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };

  const toggleRule = (id: number) => {
    setRules((current) => current.map((rule) => rule.id === id ? { ...rule, active: !rule.active } : rule));
    const selected = rules.find((rule) => rule.id === id);
    notify(selected?.active ? "Automation paused" : "Automation activated");
  };

  const createRule = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newName.trim()) return;
    const rule: AutomationRule = {
      id: Date.now(), name: newName.trim(), description: "Custom automation rule created in your workspace.",
      trigger: newTrigger, action: newAction, channel: "All channels", active: true, runs: 0, category: "Support",
    };
    setRules((current) => [rule, ...current]);
    setNewName("");
    setShowCreate(false);
    setFilter("All automations");
    notify("New automation created");
  };

  const activeCount = rules.filter((rule) => rule.active).length;
  const totalRuns = rules.reduce((sum, rule) => sum + rule.runs, 0);

  return (
    <div className="sr-automation-page">
      <div className="sr-automation-heading">
        <div>
          <div className="sr-automation-eyebrow"><MiniIcon name="sparkles" size={14}/> AI AUTOMATION</div>
          <h1>Automations</h1>
          <p>Manage universal AI replies and smart workflows that handle customer conversations with minimal training.</p>
        </div>
        <div className="sr-automation-heading-actions">
          <button className="sr-automation-secondary" onClick={() => notify("Workflow preview is ready to configure")}><MiniIcon name="play" size={15}/> Test workflow</button>
          <button className="sr-automation-primary" onClick={() => setShowCreate(true)}><MiniIcon name="plus" size={16}/> Create automation</button>
        </div>
      </div>

      <div className="sr-automation-stats">
        <div className="sr-automation-stat"><div className="sr-automation-stat-icon violet"><MiniIcon name="zap"/></div><div><span>Active automations</span><strong>{activeCount}<small> / {rules.length}</small></strong><em>Running in your workspace</em></div></div>
        <div className="sr-automation-stat"><div className="sr-automation-stat-icon green"><MiniIcon name="check"/></div><div><span>Automated actions</span><strong>{totalRuns.toLocaleString()}</strong><em><b>+18.6%</b> this month</em></div></div>
        <div className="sr-automation-stat"><div className="sr-automation-stat-icon blue"><MiniIcon name="clock"/></div><div><span>Time saved</span><strong>42.8 <small>hrs</small></strong><em>Estimated this month</em></div></div>
        <div className="sr-automation-stat"><div className="sr-automation-stat-icon orange"><MiniIcon name="message"/></div><div><span>Auto-handled chats</span><strong>68<small>%</small></strong><em>Of eligible conversations</em></div></div>
      </div>

      <section className="sr-automation-feature">
        <div className="sr-automation-feature-icon"><MiniIcon name="sparkles" size={23}/></div>
        <div className="sr-automation-feature-copy"><span className="sr-automation-feature-label">SLEEPREPLY AI WORKFLOW BUILDER</span><h2>Let AI take care of the repetitive work</h2><p>Use triggers, conditions, and actions to create customer experiences that feel personal—at scale.</p></div>
        <button onClick={() => setShowCreate(true)} className="sr-automation-feature-button">Build a workflow <MiniIcon name="arrow" size={15}/></button>
      </section>

      <section className="sr-universal-ai-card">
        <div className="sr-universal-ai-top">
          <div className="sr-universal-ai-badge"><MiniIcon name="bot" size={15}/> UNIVERSAL AI ASSISTANT</div>
          <label className="sr-universal-ai-master-toggle" aria-label="Enable universal AI auto reply">
            <span>{universalAutoReply ? "Enabled" : "Paused"}</span>
            <button type="button" className={`sr-automation-toggle ${universalAutoReply ? "on" : ""}`} onClick={() => { setUniversalAutoReply(v => !v); notify(universalAutoReply ? "Universal AI auto-reply paused" : "Universal AI auto-reply enabled"); }} aria-pressed={universalAutoReply}><span/></button>
          </label>
        </div>
        <div className="sr-universal-ai-main">
          <div className="sr-universal-ai-copy">
            <h2>Let AI reply to every customer conversation</h2>
            <p>SleepReply understands everyday customer messages out of the box—questions, greetings, sales inquiries, complaints, follow-ups and unexpected messages. Your Knowledge Base adds business-specific accuracy; it is not required for the AI to know how to hold a conversation.</p>
            <div className="sr-universal-ai-chips"><span><MiniIcon name="check" size={13}/> Natural, context-aware replies</span><span><MiniIcon name="check" size={13}/> Minimal training required</span><span><MiniIcon name="check" size={13}/> Human handoff when needed</span></div>
          </div>
          <div className="sr-universal-ai-config">
            <label>Reply mode<select value={replyMode} onChange={e => setReplyMode(e.target.value)}><option>Full auto-reply</option><option>AI suggestions only</option><option>Auto-reply outside business hours</option></select></label>
            <label className="sr-universal-ai-option"><span><strong>Use business knowledge</strong><small>Ground answers in your services, prices, policies and documents.</small></span><input type="checkbox" checked={businessGrounding} onChange={e => setBusinessGrounding(e.target.checked)}/></label>
            <label className="sr-universal-ai-option"><span><strong>Remember conversation context</strong><small>Use previous messages in the same customer thread for relevant follow-ups.</small></span><input type="checkbox" checked={memoryEnabled} onChange={e => setMemoryEnabled(e.target.checked)}/></label>
            <label className="sr-universal-ai-option"><span><strong>Escalate uncertain or sensitive cases</strong><small>Hand off instead of guessing about money, orders, refunds or commitments.</small></span><input type="checkbox" checked={humanHandoff} onChange={e => setHumanHandoff(e.target.checked)}/></label>
            <label className="sr-universal-ai-option"><span><strong>Never invent business facts</strong><small>If details are missing, ask a question or say a teammate will confirm.</small></span><input type="checkbox" checked={safeReplyOnly} onChange={e => setSafeReplyOnly(e.target.checked)}/></label>
          </div>
        </div>
        <div className="sr-universal-ai-footer"><span className={universalAutoReply ? "live" : "paused"}><i/>{universalAutoReply ? `AI assistant ${replyMode.toLowerCase()} is on` : "AI assistant is paused"}</span><span>Settings shown here are workspace demo state; live replies require an AI provider and connected messaging channel.</span></div>
      </section>

      <section className="sr-automation-panel">
        <div className="sr-automation-panel-heading">
          <div><h2>Your automation rules</h2><p>Manage the workflows currently configured for your workspace.</p></div>
          <div className="sr-automation-toolbar">
            <label className="sr-automation-search"><MiniIcon name="filter" size={15}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search automations..." /></label>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter automations"><option>All automations</option><option>Active</option><option>Paused</option></select>
          </div>
        </div>
        <div className="sr-automation-list">
          {visibleRules.map((rule) => (
            <article className="sr-automation-rule" key={rule.id}>
              <div className={`sr-automation-rule-icon ${rule.category.toLowerCase()}`}><MiniIcon name={rule.category === "Sales" ? "arrow" : rule.category === "Support" ? "message" : "sparkles"}/></div>
              <div className="sr-automation-rule-main"><div className="sr-automation-rule-title"><h3>{rule.name}</h3><span className={`sr-automation-status ${rule.active ? "active" : "paused"}`}><i/>{rule.active ? "Active" : "Paused"}</span></div><p>{rule.description}</p><div className="sr-automation-rule-meta"><span><b>When</b> {rule.trigger}</span><span className="sr-automation-meta-arrow">→</span><span><b>Then</b> {rule.action}</span><span className="sr-automation-channel">{rule.channel}</span></div></div>
              <div className="sr-automation-rule-runs"><strong>{rule.runs.toLocaleString()}</strong><span>runs</span></div>
              <button className={`sr-automation-toggle ${rule.active ? "on" : ""}`} onClick={() => toggleRule(rule.id)} aria-label={`${rule.active ? "Pause" : "Activate"} ${rule.name}`} aria-pressed={rule.active}><span/></button>
              <button className="sr-automation-more" onClick={() => notify(`Options for “${rule.name}”`)} aria-label="More options"><MiniIcon name="more"/></button>
            </article>
          ))}
          {visibleRules.length === 0 && <div className="sr-automation-empty"><MiniIcon name="bot" size={28}/><strong>No automations found</strong><span>Try another search or create a new workflow.</span></div>}
        </div>
        <div className="sr-automation-list-footer"><span>Showing {visibleRules.length} of {rules.length} automations</span><button onClick={() => notify("All automation activity loaded")}>View activity log <MiniIcon name="arrow" size={13}/></button></div>
      </section>

      <div className="sr-automation-bottom-grid">
        <section className="sr-automation-small-panel"><div className="sr-automation-small-panel-head"><div><h2>Workflow activity</h2><p>Automated actions over the last 7 days</p></div><span className="sr-automation-trend">+12.4%</span></div><div className="sr-automation-chart">{[36,51,44,66,58,78,91].map((height,index)=><div key={index} className="sr-automation-chart-column"><span style={{height:`${height}%`}}/><small>{["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][index]}</small></div>)}</div></section>
        <section className="sr-automation-small-panel"><div className="sr-automation-small-panel-head"><div><h2>Automation health</h2><p>Current workflow status</p></div><span className="sr-automation-health"><i/> Healthy</span></div><div className="sr-automation-health-row"><span>Successful actions</span><strong>98.7%</strong></div><div className="sr-automation-health-track"><span style={{width:"98.7%"}}/></div><div className="sr-automation-health-row"><span>Needs your attention</span><strong>2 rules</strong></div><p className="sr-automation-health-note">Two paused workflows are ready for review whenever you are.</p><button className="sr-automation-review" onClick={() => setFilter("Paused")}>Review paused rules <MiniIcon name="arrow" size={14}/></button></section>
      </div>

      {showCreate && <div className="sr-automation-modal-overlay" onClick={() => setShowCreate(false)}><div className="sr-automation-modal" onClick={(e) => e.stopPropagation()}><div className="sr-automation-modal-head"><div><span>NEW WORKFLOW</span><h2>Create an automation</h2><p>Choose what starts the workflow and what SleepReply should do.</p></div><button onClick={() => setShowCreate(false)} aria-label="Close"><MiniIcon name="close"/></button></div><form onSubmit={createRule}><label>Automation name<input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Welcome new Instagram leads" required/></label><label>When this happens<select value={newTrigger} onChange={(e) => setNewTrigger(e.target.value)}><option>New conversation</option><option>Outside business hours</option><option>Lead intent detected</option><option>No reply for 2 hours</option><option>Conversation resolved</option><option>Urgent intent detected</option></select></label><label>Then do this<select value={newAction} onChange={(e) => setNewAction(e.target.value)}><option>Send welcome message</option><option>Send away message</option><option>Collect lead information</option><option>Send follow-up</option><option>Assign to support team</option><option>Send satisfaction survey</option></select></label><div className="sr-automation-modal-actions"><button type="button" className="sr-automation-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button type="submit" className="sr-automation-primary"><MiniIcon name="plus" size={15}/> Create automation</button></div></form></div></div>}
      {toast && <div className="sr-automation-toast">{toast}</div>}
    </div>
  );
}
