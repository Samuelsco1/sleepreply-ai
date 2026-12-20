import type { ReactNode } from "react";
import { requireInstallation } from "@/lib/installation/guard";

export default async function DashboardServerLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireInstallation();

  return <>{children}</>;
}