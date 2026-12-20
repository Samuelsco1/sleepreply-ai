import { getInstallationConfig } from "@/lib/installation/config";

export async function getBranding() {
  const config = await getInstallationConfig();

  return {
    companyName: config.companyName || "SleepReply AI",
    companyDescription:
      config.companyDescription || "AI Sales and Customer Automation",
    companyWebsite: config.companyWebsite || "",
    logoUrl: config.logoUrl || "",
    faviconUrl: config.faviconUrl || "",
    primaryColor: config.primaryColor || "#7054F6",
    secondaryColor: config.secondaryColor || "#5B3EE4",
    welcomeMessage:
      config.welcomeMessage || "Welcome! How can we help your business today?",
  };
}