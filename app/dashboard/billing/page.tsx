"use client";

import { useCallback, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import "./billing.css";

type PlanId = "free" | "premium" | "pro";

type Workspace = {
  id: string;
  name?: string;
};

type Subscription = {
  id?: string;
  workspace_id: string;
  plan: string;
  status: string;
  billing_cycle?: string | null;
  current_period_start?: string | null;
  current_period_end?: string | null;
  created_at?: string | null;
};

type Usage = {
  ai_messages: number;
  conversations: number;
  contacts: number;
  integrations: number;
};

type BillingRecord = {
  id: string;
  amount: number;
  currency: string;
  status: string;
  description?: string | null;
  created_at: string;
};

const PLANS = [
  {
    id: "free" as PlanId,
    name: "Free",
    price: 0,
    description: "Explore AI customer conversations.",
    features: [
      "1 connected channel",
      "Basic AI auto-replies",
      "100 AI messages per month",
      "Basic inbox",
      "Contact management",
      "Community support",
    ],
    limits: {
      ai_messages: 100,
      integrations: 1,
      contacts: 500,
      conversations: 1000,
    },
  },
  {
    id: "premium" as PlanId,
    name: "Premium",
    price: 20,
    description: "Automate your growing business.",
    features: [
      "5 connected channels",
      "Advanced AI auto-replies",
      "5,000 AI messages per month",
      "Advanced automation",
      "AI knowledge training",
      "Customer lead management",
      "Priority support",
    ],
    limits: {
      ai_messages: 5000,
      integrations: 5,
      contacts: 10000,
      conversations: 50000,
    },
  },
  {
    id: "pro" as PlanId,
    name: "Pro",
    price: 45,
    description: "Scale customer conversations.",
    features: [
      "Unlimited connected channels",
      "Advanced AI automation",
      "20,000 AI messages per month",
      "Advanced AI knowledge training",
      "Sales and lead automation",
      "Team collaboration",
      "Priority support",
    ],
    limits: {
      ai_messages: 20000,
      integrations: 999,
      contacts: 999999,
      conversations: 200000,
    },
  },
];

const EMPTY_USAGE: Usage = {
  ai_messages: 0,
  conversations: 0,
  contacts: 0,
  integrations: 0,
};

function normalizePlan(plan?: string | null): PlanId {
  const value = (plan || "free").toLowerCase();

  if (value === "premium") return "premium";
  if (value === "pro") return "pro";

  return "free";
}

function formatDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatCurrency(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(amount);
  } catch {
    return `${currency || "USD"} ${amount.toFixed(2)}`;
  }
}

function UsageBar({
  label,
  used,
  limit,
}: {
  label: string;
  used: number;
  limit: number;
}) {
  const percentage =
    limit <= 0 ? 0 : Math.min(100, Math.round((used / limit) * 100));

  return (
    <div className="usage-item">
      <div className="usage-heading">
        <span>{label}</span>
        <strong>
          {used.toLocaleString()} / {limit.toLocaleString()}
        </strong>
      </div>

      <div className="usage-track">
        <div
          className={`usage-fill ${percentage >= 90 ? "usage-warning" : ""}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="usage-caption">{percentage}% used</div>
    </div>
  );
}

export default function BillingPage() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [usage, setUsage] = useState<Usage>(EMPTY_USAGE);
  const [history, setHistory] = useState<BillingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<PlanId | null>(null);

  const loadBilling = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const supabase = createSupabaseBrowserClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please sign in to view billing.");
      }

      const { data: ws, error: workspaceError } = await supabase
        .from("workspaces")
        .select("id,name")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (workspaceError) throw workspaceError;

      if (!ws) {
        setWorkspace(null);
        setSubscription(null);
        setUsage(EMPTY_USAGE);
        setHistory([]);
        return;
      }

      setWorkspace(ws);

      const { data: subscriptionData, error: subscriptionError } =
        await supabase
          .from("subscriptions")
          .select("*")
          .eq("workspace_id", ws.id)
          .maybeSingle();

      if (subscriptionError) {
        throw subscriptionError;
      }

      setSubscription(subscriptionData as Subscription | null);

      const [
        messagesResult,
        conversationsResult,
        contactsResult,
        channelsResult,
      ] = await Promise.all([
        supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .eq("workspace_id", ws.id)
          .eq("ai_generated", true),

        supabase
          .from("conversations")
          .select("id", { count: "exact", head: true })
          .eq("workspace_id", ws.id),

        supabase
          .from("customers")
          .select("id", { count: "exact", head: true })
          .eq("workspace_id", ws.id),

        supabase
          .from("connected_channels_safe")
          .select("id", { count: "exact", head: true })
          .eq("workspace_id", ws.id)
          .eq("is_connected", true)
          .eq("is_enabled", true),
      ]);

      const usageResults = [
        messagesResult,
        conversationsResult,
        contactsResult,
        channelsResult,
      ];
      const failedUsageQuery = usageResults.find((result) => result.error);
      if (failedUsageQuery?.error) throw failedUsageQuery.error;

      setUsage({
        ai_messages: messagesResult.count ?? 0,
        conversations: conversationsResult.count ?? 0,
        contacts: contactsResult.count ?? 0,
        integrations: channelsResult.count ?? 0,
      });

      const { data: billingData, error: billingError } = await supabase
        .from("billing_history")
        .select("id,amount,currency,status,description,created_at")
        .eq("workspace_id", ws.id)
        .order("created_at", { ascending: false })
        .limit(10);

      if (billingError) {
        // Billing history is optional until payment integration is configured.
        setHistory([]);
      } else {
        setHistory((billingData ?? []) as BillingRecord[]);
      }
    } catch (err) {
      console.error("Billing load error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load billing information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBilling();
  }, [loadBilling]);

  const currentPlan = normalizePlan(subscription?.plan);
  const planDetails = PLANS.find((plan) => plan.id === currentPlan) ?? PLANS[0];

  const handleUpgrade = (planId: PlanId) => {
    if (planId === currentPlan) {
      setNotice("This is already your current plan.");
      return;
    }

    if (planId === "free") {
      setNotice(
        "To downgrade, contact support or use the subscription cancellation flow once billing is configured."
      );
      return;
    }

    setSelectedPlan(planId);

    setNotice(
      `You selected ${planId.toUpperCase()}. Payment checkout and verified subscription activation must be configured before an upgrade can be completed.`
    );
  };

  return (
    <div className="billing-page sr-billing-page">
      <style jsx>{`
        .billing-page {
          min-height: 100vh;
          background: #f7f8fc;
          padding: 34px;
          color: #17182b;
          font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont,
            "Segoe UI", sans-serif;
        }

        .shell {
          max-width: 1320px;
          margin: 0 auto;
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

        .heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 20px;
          margin-bottom: 30px;
        }

        h1 {
          margin: 0;
          font-size: 31px;
          font-weight: 750;
          letter-spacing: -1px;
        }

        .subtitle {
          font-size: 14px;
          line-height: 1.7;
          color: #77798e;
          margin-top: 9px;
        }

        .refresh {
          border: 1px solid #e6e6f0;
          background: white;
          padding: 11px 15px;
          border-radius: 11px;
          font-size: 13px;
          cursor: pointer;
        }

        .error,
        .notice {
          padding: 15px 17px;
          border-radius: 12px;
          margin-bottom: 20px;
          font-size: 13px;
          line-height: 1.7;
        }

        .error {
          background: #fff0f0;
          color: #a52d2d;
          border: 1px solid #ffd6d6;
        }

        .notice {
          background: #f0edff;
          color: #5847b2;
          border: 1px solid #e0d9ff;
        }

        .current-plan {
          background: #fff;
          border: 1px solid #ececf4;
          border-radius: 18px;
          padding: 25px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;
          margin-bottom: 28px;
          box-shadow: 0 3px 15px rgba(32, 30, 72, 0.025);
        }

        .plan-label {
          color: #85869a;
          font-size: 13px;
          margin-bottom: 10px;
        }

        .current-name {
          font-size: 26px;
          font-weight: 750;
          letter-spacing: -0.8px;
        }

        .current-description {
          font-size: 13px;
          color: #77798e;
          margin-top: 8px;
        }

        .plan-status {
          display: inline-block;
          background: #e9f8ef;
          color: #16834f;
          border-radius: 20px;
          padding: 7px 11px;
          font-size: 11px;
          font-weight: 650;
          margin-top: 13px;
        }

        .current-price {
          text-align: right;
          font-size: 29px;
          font-weight: 750;
          white-space: nowrap;
        }

        .current-price small {
          font-size: 13px;
          color: #85869a;
          font-weight: 500;
        }

        .section-title {
          margin: 30px 0 18px;
          font-size: 20px;
          font-weight: 750;
          letter-spacing: -0.5px;
        }

        .section-subtitle {
          font-size: 13px;
          color: #85869a;
          margin-top: 7px;
        }

        .plan-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }

        .plan-card {
          background: white;
          border: 1px solid #ececf4;
          border-radius: 18px;
          padding: 25px;
          position: relative;
          box-shadow: 0 3px 15px rgba(32, 30, 72, 0.025);
        }

        .plan-card.popular {
          border: 1.5px solid #8069e5;
          box-shadow: 0 8px 25px rgba(109, 85, 223, 0.08);
        }

        .popular-label {
          background: #6d55df;
          color: white;
          border-radius: 20px;
          padding: 6px 10px;
          font-size: 10px;
          font-weight: 700;
          position: absolute;
          top: 19px;
          right: 19px;
        }

        .plan-name {
          font-size: 17px;
          font-weight: 750;
          margin: 0;
        }

        .plan-description {
          color: #85869a;
          font-size: 13px;
          line-height: 1.6;
          min-height: 40px;
          margin-top: 9px;
        }

        .plan-price {
          font-size: 35px;
          font-weight: 800;
          letter-spacing: -1.2px;
          margin-top: 22px;
        }

        .plan-price span {
          color: #85869a;
          font-size: 13px;
          font-weight: 500;
          letter-spacing: 0;
        }

        .plan-button {
          width: 100%;
          border: 1px solid #e6e6f0;
          border-radius: 11px;
          padding: 12px;
          background: #fff;
          color: #34334a;
          font-size: 13px;
          font-weight: 650;
          margin: 20px 0;
          cursor: pointer;
        }

        .plan-button.primary {
          background: #6d55df;
          color: white;
          border-color: #6d55df;
        }

        .plan-button.current {
          background: #f0edff;
          color: #6d55df;
          border-color: #e0d9ff;
        }

        .feature-list {
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .feature-list li {
          font-size: 13px;
          color: #66677d;
          line-height: 1.6;
          padding: 9px 0;
          display: flex;
          gap: 10px;
        }

        .check {
          color: #6d55df;
          font-weight: 800;
        }

        .usage-card {
          background: white;
          border: 1px solid #ececf4;
          border-radius: 18px;
          padding: 25px;
          margin-top: 28px;
        }

        .usage-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 25px 35px;
          margin-top: 22px;
        }

        .usage-item {
          min-width: 0;
        }

        .usage-heading {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          font-size: 13px;
          margin-bottom: 11px;
        }

        .usage-heading span {
          color: #77798e;
        }

        .usage-heading strong {
          color: #35344a;
        }

        .usage-track {
          height: 8px;
          background: #f0eff7;
          border-radius: 10px;
          overflow: hidden;
        }

        .usage-fill {
          height: 100%;
          background: #8069e5;
          border-radius: 10px;
        }

        .usage-warning {
          background: #e5a13b;
        }

        .usage-caption {
          font-size: 11px;
          color: #85869a;
          margin-top: 8px;
        }

        .history-card {
          background: white;
          border: 1px solid #ececf4;
          border-radius: 18px;
          padding: 25px;
          margin-top: 28px;
          overflow: hidden;
        }

        .table-wrap {
          overflow-x: auto;
          margin-top: 18px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          min-width: 600px;
        }

        th {
          text-align: left;
          color: #85869a;
          font-size: 12px;
          font-weight: 600;
          padding: 13px 12px;
          background: #fafaff;
        }

        td {
          padding: 16px 12px;
          border-bottom: 1px solid #f0f0f5;
          font-size: 13px;
          color: #4c4b62;
        }

        .paid {
          color: #16834f;
          background: #e9f8ef;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 11px;
        }

        .pending {
          color: #a36c12;
          background: #fff5df;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 11px;
        }

        .failed {
          color: #a52d2d;
          background: #fff0f0;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 11px;
        }

        .empty {
          padding: 35px 20px;
          text-align: center;
          color: #85869a;
          font-size: 13px;
        }

        .support-note {
          background: #f0edff;
          border: 1px solid #e0d9ff;
          border-radius: 15px;
          padding: 20px;
          margin-top: 25px;
          font-size: 13px;
          line-height: 1.7;
          color: #5847b2;
        }

        .support-note strong {
          display: block;
          margin-bottom: 5px;
        }

        @media (max-width: 1000px) {
          .plan-grid {
            grid-template-columns: 1fr 1fr;
          }

          .plan-grid .plan-card:last-child {
            grid-column: 1 / -1;
          }
        }

        @media (max-width: 700px) {
          .billing-page {
            padding: 22px 14px;
          }

          .heading {
            flex-direction: column;
          }

          h1 {
            font-size: 26px;
          }

          .current-plan {
            align-items: flex-start;
            flex-direction: column;
          }

          .current-price {
            text-align: left;
          }

          .plan-grid {
            grid-template-columns: 1fr;
          }

          .plan-grid .plan-card:last-child {
            grid-column: auto;
          }

          .usage-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="shell">
        <div className="heading">
          <div>
            <div className="breadcrumb">
              Dashboard / <span>Billing</span>
            </div>

            <h1>Subscription & Billing</h1>

            <p className="subtitle">
              Manage your subscription, monitor usage and view billing activity.
            </p>
          </div>

          <button className="refresh" onClick={loadBilling}>
            ↻ Refresh
          </button>
        </div>

        {error && <div className="error">{error}</div>}

        {notice && (
          <div className="notice">
            {notice}
            <button
              onClick={() => setNotice("")}
              style={{
                float: "right",
                border: "none",
                background: "transparent",
                color: "inherit",
                cursor: "pointer",
              }}
            >
              ✕
            </button>
          </div>
        )}

        {loading ? (
          <div className="empty">Loading subscription details...</div>
        ) : (
          <>
            <div className="current-plan">
              <div>
                <div className="plan-label">Your current subscription</div>

                <div className="current-name">{planDetails.name} Plan</div>

                <div className="current-description">
                  {workspace?.name || "Your workspace"}
                </div>

                <div className="plan-status">
                  {subscription?.status
                    ? subscription.status.toUpperCase()
                    : "DEFAULT PLAN"}
                </div>

                <div className="current-description">
                  {subscription?.current_period_end
                    ? `Renews or expires on ${formatDate(
                        subscription.current_period_end
                      )}`
                    : "Billing period not available"}
                </div>
              </div>

              <div className="current-price">
                ${planDetails.price}
                <small> / month</small>
              </div>
            </div>

            <div className="section-title">
              Choose your plan
              <div className="section-subtitle">
                Select the plan that best fits your business.
              </div>
            </div>

            <div className="plan-grid">
              {PLANS.map((plan) => {
                const isCurrent = plan.id === currentPlan;
                const isPopular = plan.id === "premium";

                return (
                  <div
                    className={`plan-card ${isPopular ? "popular" : ""}`}
                    key={plan.id}
                  >
                    {isPopular && (
                      <div className="popular-label">MOST POPULAR</div>
                    )}

                    <h3 className="plan-name">{plan.name}</h3>

                    <div className="plan-description">
                      {plan.description}
                    </div>

                    <div className="plan-price">
                      ${plan.price}
                      <span> / month</span>
                    </div>

                    <button
                      className={`plan-button ${
                        isCurrent
                          ? "current"
                          : plan.id === "premium"
                          ? "primary"
                          : ""
                      }`}
                      onClick={() => handleUpgrade(plan.id)}
                      disabled={selectedPlan === plan.id}
                    >
                      {isCurrent
                        ? "Current Plan"
                        : selectedPlan === plan.id
                        ? "Selected"
                        : plan.id === "free"
                        ? "Downgrade"
                        : "Upgrade"}
                    </button>

                    <ul className="feature-list">
                      {plan.features.map((feature) => (
                        <li key={feature}>
                          <span className="check">✓</span>
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            <div className="usage-card">
              <div className="section-title" style={{ marginTop: 0 }}>
                Usage overview
                <div className="section-subtitle">
                  Current workspace activity compared with your plan limits.
                </div>
              </div>

              <div className="usage-grid">
                <UsageBar
                  label="AI-generated messages"
                  used={usage.ai_messages}
                  limit={planDetails.limits.ai_messages}
                />

                <UsageBar
                  label="Connected integrations"
                  used={usage.integrations}
                  limit={planDetails.limits.integrations}
                />

                <UsageBar
                  label="Customer contacts"
                  used={usage.contacts}
                  limit={planDetails.limits.contacts}
                />

                <UsageBar
                  label="Conversations"
                  used={usage.conversations}
                  limit={planDetails.limits.conversations}
                />
              </div>
            </div>

            <div className="history-card">
              <div className="section-title" style={{ marginTop: 0 }}>
                Billing history
                <div className="section-subtitle">
                  Recent subscription and payment records.
                </div>
              </div>

              {history.length === 0 ? (
                <div className="empty">
                  No billing records available yet.
                  <br />
                  Verified payments will appear here once checkout is
                  integrated.
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Description</th>
                        <th>Date</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {history.map((record) => {
                        const status = record.status.toLowerCase();

                        return (
                          <tr key={record.id}>
                            <td>
                              {record.description || "Subscription payment"}
                            </td>

                            <td>{formatDate(record.created_at)}</td>

                            <td>
                              {formatCurrency(
                                record.amount,
                                record.currency
                              )}
                            </td>

                            <td>
                              <span
                                className={
                                  status === "paid" ||
                                  status === "success" ||
                                  status === "successful"
                                    ? "paid"
                                    : status === "pending"
                                    ? "pending"
                                    : "failed"
                                }
                              >
                                {record.status.toUpperCase()}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="support-note">
              <strong>Billing and payment security</strong>
              Upgrades should be activated only after a verified payment
              provider webhook confirms successful payment. The upgrade
              buttons currently show plan selection and do not process
              payments or change your subscription in Supabase.
            </div>
          </>
        )}
      </div>
    </div>
  );
}