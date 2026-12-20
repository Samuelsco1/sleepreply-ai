export interface InstallationBranding {
  companyName: string;
  companyDescription: string;
  companyWebsite: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  secondaryColor: string;
  welcomeMessage: string;
  adminEmail: string;
}

export const DEFAULT_BRANDING: InstallationBranding = {
  companyName: "SleepReply AI",
  companyDescription: "AI Sales and Customer Automation",
  companyWebsite: "",
  logoUrl: "",
  faviconUrl: "",
  primaryColor: "#7054F6",
  secondaryColor: "#5B3EE4",
  welcomeMessage: "Welcome! Our AI assistant is here to help you.",
  adminEmail: "",
};