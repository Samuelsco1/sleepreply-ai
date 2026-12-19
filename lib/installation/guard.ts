import { redirect } from "next/navigation";
import { isInstallationComplete } from "@/lib/installation/config";

export async function requireInstallation() {
  const installed = await isInstallationComplete();

  if (!installed) {
    redirect("/setup");
  }
}

export async function redirectIfInstalled() {
  const installed = await isInstallationComplete();

  if (installed) {
    redirect("/login");
  }
}