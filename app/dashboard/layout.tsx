import type { ReactNode } from "react";
import "./overview.css";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}