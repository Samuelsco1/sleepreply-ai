import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_INSTALLATION_CONFIG,
  getInstallationConfig,
  isInstallationComplete,
  saveInstallationConfig,
  uploadInstallationLogo,
} from "@/lib/installation/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_LOGO_SIZE = 2 * 1024 * 1024;
const ALLOWED_LOGO_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  // SVG can contain active content; intentionally excluded from uploads.
};

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
function isValidColor(color: string) {
  return /^#[0-9A-Fa-f]{6}$/.test(color);
}
function safeErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown server error";
}

export async function GET() {
  try {
    const config = await getInstallationConfig();
    // Public status only. Never expose administrator email or full config here.
    return NextResponse.json(
      { success: true, installed: config.installationCompleted },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (error) {
    console.error("Installation status retrieval failed:", error);
    return NextResponse.json(
      { success: false, error: "Unable to retrieve installation status." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (await isInstallationComplete()) {
      return NextResponse.json(
        { success: false, error: "This application has already been installed." },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const companyName = String(formData.get("companyName") || "").trim();
    const companyDescription = String(formData.get("companyDescription") || "").trim();
    const companyWebsite = String(formData.get("companyWebsite") || "").trim();
    const adminEmail = String(formData.get("adminEmail") || "").trim().toLowerCase();
    const welcomeMessage = String(formData.get("welcomeMessage") || "").trim();
    const primaryColor = String(formData.get("primaryColor") || "#7054F6").trim();
    const secondaryColor = String(formData.get("secondaryColor") || "#5B3EE4").trim();

    if (!companyName || companyName.length > 100) {
      return NextResponse.json({ success: false, error: "Company name is required and must be under 100 characters." }, { status: 400 });
    }
    if (!isValidEmail(adminEmail)) {
      return NextResponse.json({ success: false, error: "Please provide a valid administrator email address." }, { status: 400 });
    }
    if (!isValidColor(primaryColor) || !isValidColor(secondaryColor)) {
      return NextResponse.json({ success: false, error: "Please provide valid hexadecimal brand colors." }, { status: 400 });
    }
    if (companyWebsite) {
      try {
        const parsed = new URL(companyWebsite);
        if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Bad protocol");
      } catch {
        return NextResponse.json({ success: false, error: "Please provide a valid company website URL." }, { status: 400 });
      }
    }

    let logoUrl = "";
    const logo = formData.get("logo");
    if (logo instanceof File && logo.size > 0) {
      if (logo.size > MAX_LOGO_SIZE) {
        return NextResponse.json({ success: false, error: "Logo must not exceed 2MB." }, { status: 400 });
      }
      const extension = ALLOWED_LOGO_TYPES[logo.type];
      if (!extension) {
        return NextResponse.json({ success: false, error: "Unsupported logo format. Use PNG, JPG or WEBP." }, { status: 400 });
      }
      logoUrl = await uploadInstallationLogo(logo, extension);
    }

    const existingConfig = await getInstallationConfig();
    await saveInstallationConfig({
      ...DEFAULT_INSTALLATION_CONFIG,
      ...existingConfig,
      installationCompleted: true,
      installedAt: new Date().toISOString(),
      companyName,
      companyDescription,
      companyWebsite,
      logoUrl: logoUrl || existingConfig.logoUrl || "",
      faviconUrl: existingConfig.faviconUrl || "",
      primaryColor,
      secondaryColor,
      welcomeMessage,
      adminEmail,
    });

    return NextResponse.json({ success: true, message: "Installation completed successfully.", redirectTo: "/login" });
  } catch (error) {
    // Detailed diagnostic is logged server-side; client gets a helpful but safe message.
    console.error("Installation setup failed:", error);
    const message = safeErrorMessage(error);
    if (message.includes("SUPABASE_URL") || message.includes("installation_settings") || message.includes("installation-assets")) {
      return NextResponse.json(
        { success: false, error: "Installation storage is not configured correctly. Check the Supabase setup and Vercel environment variables." },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { success: false, error: "Installation failed. Check the Vercel Function logs for the exact server error." },
      { status: 500 }
    );
  }
}
