import type { ReactNode } from "react";
import DashboardShell from "./dashboard-shell";
import "./dashboard.css";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="dashboard-layout">
      <DashboardShell>
        <div className="dashboard-layout__workspace">
          <div className="dashboard-layout__page">
            {children}
          </div>
        </div>
      </DashboardShell>
    </div>
  );
}