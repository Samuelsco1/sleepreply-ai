import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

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
const SUPABASE_TABLE = "installation_settings";
const SUPABASE_ROW_ID = "primary";
const STORAGE_BUCKET = "installation-assets";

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
  welcomeMessage: "Welcome! Our AI assistant is here to help you.",
  adminEmail: "",
};

/**
 * Determines which storage driver should be used.
 *
 * Explicit environment configuration takes priority.
 * Vercel defaults to Supabase because its filesystem is ephemeral.
 * Docker/VPS defaults to persistent local filesystem storage.
 */
function getSupabaseStorageDriver(): boolean {
  const driver = process.env.INSTALLATION_STORAGE_DRIVER?.toLowerCase();

  if (driver === "supabase") {
    return true;
  }

  if (driver === "filesystem") {
    return false;
  }

  return process.env.VERCEL === "1";
}

/**
 * Creates a Supabase admin client using the service-role key.
 * This function must only be called from server-side code.
 */
function getSupabaseAdmin() {
  const url =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Supabase installation storage selected, but SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are missing."
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Retrieves installation configuration from Supabase or local storage.
 */
export async function getInstallationConfig(): Promise<InstallationConfig> {
  if (getSupabaseStorageDriver()) {
    const { data, error } = await getSupabaseAdmin()
      .from(SUPABASE_TABLE)
      .select("config")
      .eq("id", SUPABASE_ROW_ID)
      .maybeSingle();

    if (error) {
      throw new Error(
        `Could not read installation config: ${error.message}`
      );
    }

    return {
      ...DEFAULT_INSTALLATION_CONFIG,
      ...(data?.config ?? {}),
    };
  }

  try {
    const file = await fs.readFile(CONFIG_FILE, "utf8");

    return {
      ...DEFAULT_INSTALLATION_CONFIG,
      ...JSON.parse(file),
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return DEFAULT_INSTALLATION_CONFIG;
    }

    throw error;
  }
}

/**
 * Checks whether the application installation has been completed.
 */
export async function isInstallationComplete(): Promise<boolean> {
  const config = await getInstallationConfig();

  return config.installationCompleted;
}

/**
 * Saves installation configuration to Supabase or local storage.
 */
export async function saveInstallationConfig(
  config: InstallationConfig
): Promise<void> {
  if (getSupabaseStorageDriver()) {
    const { error } = await getSupabaseAdmin()
      .from(SUPABASE_TABLE)
      .upsert({
        id: SUPABASE_ROW_ID,
        config,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      throw new Error(
        `Could not save installation config: ${error.message}`
      );
    }

    return;
  }

  await fs.mkdir(DATA_DIRECTORY, {
    recursive: true,
  });

  await fs.writeFile(
    CONFIG_FILE,
    JSON.stringify(config, null, 2),
    "utf8"
  );
}

/**
 * Uploads the installation logo.
 *
 * Supabase Storage is used on Vercel.
 * Local persistent filesystem storage is used on Docker/VPS.
 */
export async function uploadInstallationLogo(
  file: File,
  extension: string
): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());

  if (getSupabaseStorageDriver()) {
    const supabase = getSupabaseAdmin();

    const objectPath = `branding/company-logo-${Date.now()}.${extension}`;

    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(objectPath, buffer, {
        contentType: file.type,
        upsert: true,
        cacheControl: "3600",
      });

    if (error) {
      throw new Error(`Logo upload failed: ${error.message}`);
    }

    const { data } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(objectPath);

    return data.publicUrl;
  }

  const uploadDirectory = path.join(
    process.cwd(),
    "public",
    "uploads",
    "branding"
  );

  await fs.mkdir(uploadDirectory, {
    recursive: true,
  });

  const filename = `company-logo.${extension}`;

  await fs.writeFile(
    path.join(uploadDirectory, filename),
    buffer
  );

  return `/uploads/branding/${filename}`;
}