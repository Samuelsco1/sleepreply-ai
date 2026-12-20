import { requireInstallation } from "@/lib/installation/guard";

export default async function InstallationCheck({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireInstallation();

  return <>{children}</>;
}