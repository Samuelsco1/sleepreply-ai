import React from "react";
import { requireInstallation } from "@/lib/installation/guard";

export default async function DashboardServerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireInstallation();

  return <>{children}</>;
}