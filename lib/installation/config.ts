import fs from "node:fs/promises";
import path from "node:path";

export interface InstallationConfig {
  installationCompleted: boolean;
  installedAt: string | null;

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

const DATA_DIRECTORY = path.join(process.cwd(), "data");

const CONFIG_FILE = path.join(DATA_DIRECTORY, "installation.json");

export const DEFAULT_INSTALLATION_CONFIG: InstallationConfig = {
  installationCompleted: false,
  installedAt: null,

  companyName: "SleepReply AI",
  companyDescription: "AI Sales and Customer Automation",
  companyWebsite: "",

  logoUrl: "",
  faviconUrl: "",

  primaryColor: "#7054F6",
  secondaryColor: "#5B3EE4",

  welcomeMessage:
    "Welcome! Our AI assistant is here to help you.",

  adminEmail: "",
};

export async function getInstallationConfig(): Promise<InstallationConfig> {
  try {
    const file = await fs.readFile(CONFIG_FILE, "utf8");

    const savedConfig = JSON.parse(file);

    return {
      ...DEFAULT_INSTALLATION_CONFIG,
      ...savedConfig,
    };
  } catch {
    return DEFAULT_INSTALLATION_CONFIG;
  }
}

export async function isInstallationComplete(): Promise<boolean> {
  const config = await getInstallationConfig();

  return config.installationCompleted;
}

export async function saveInstallationConfig(
  config: InstallationConfig
): Promise<void> {
  await fs.mkdir(DATA_DIRECTORY, {
    recursive: true,
  });

  await fs.writeFile(
    CONFIG_FILE,
    JSON.stringify(config, null, 2),
    "utf8"
  );
}