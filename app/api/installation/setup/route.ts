import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { mkdir, writeFile } from "fs/promises";

import {
  getInstallationConfig,
  isInstallationComplete,
  saveInstallationConfig,
} from "@/lib/installation/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_LOGO_SIZE = 2 * 1024 * 1024;

const ALLOWED_LOGO_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidColor(color: string) {
  return /^#[0-9A-Fa-f]{6}$/.test(color);
}

export async function GET() {
  try {
    const config = await getInstallationConfig();

    return NextResponse.json(
      {
        success: true,
        installed: config.installationCompleted,
        config: {
          companyName: config.companyName,
          companyDescription: config.companyDescription,
          companyWebsite: config.companyWebsite,
          logoUrl: config.logoUrl,
          faviconUrl: config.faviconUrl,
          primaryColor: config.primaryColor,
          secondaryColor: config.secondaryColor,
          welcomeMessage: config.welcomeMessage,
          adminEmail: config.adminEmail,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("Installation config retrieval failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to retrieve installation configuration.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Prevent the installer from running again after installation.
    const installed = await isInstallationComplete();

    if (installed) {
      return NextResponse.json(
        {
          success: false,
          error: "This application has already been installed.",
        },
        { status: 403 }
      );
    }

    const formData = await request.formData();

    const companyName = String(formData.get("companyName") || "").trim();
    const companyDescription = String(
      formData.get("companyDescription") || ""
    ).trim();

    const companyWebsite = String(
      formData.get("companyWebsite") || ""
    ).trim();

    const adminEmail = String(formData.get("adminEmail") || "")
      .trim()
      .toLowerCase();

    const welcomeMessage = String(
      formData.get("welcomeMessage") || ""
    ).trim();

    const primaryColor = String(
      formData.get("primaryColor") || "#7054F6"
    ).trim();

    const secondaryColor = String(
      formData.get("secondaryColor") || "#5B3EE4"
    ).trim();

    if (!companyName || companyName.length > 100) {
      return NextResponse.json(
        {
          success: false,
          error: "Company name is required and must be under 100 characters.",
        },
        { status: 400 }
      );
    }

    if (!isValidEmail(adminEmail)) {
      return NextResponse.json(
        {
          success: false,
          error: "Please provide a valid administrator email address.",
        },
        { status: 400 }
      );
    }

    if (!isValidColor(primaryColor) || !isValidColor(secondaryColor)) {
      return NextResponse.json(
        {
          success: false,
          error: "Please provide valid hexadecimal brand colors.",
        },
        { status: 400 }
      );
    }

    if (companyWebsite) {
      try {
        const websiteUrl = new URL(companyWebsite);

        if (
          websiteUrl.protocol !== "https:" &&
          websiteUrl.protocol !== "http:"
        ) {
          throw new Error("Invalid protocol");
        }
      } catch {
        return NextResponse.json(
          {
            success: false,
            error: "Please provide a valid company website URL.",
          },
          { status: 400 }
        );
      }
    }

    let logoUrl = "";
    const logo = formData.get("logo");

    if (logo instanceof File && logo.size > 0) {
      if (logo.size > MAX_LOGO_SIZE) {
        return NextResponse.json(
          {
            success: false,
            error: "Logo must not exceed 2MB.",
          },
          { status: 400 }
        );
      }

      const extension = ALLOWED_LOGO_TYPES[logo.type];

      if (!extension) {
        return NextResponse.json(
          {
            success: false,
            error: "Unsupported logo format. Use PNG, JPG, WEBP or SVG.",
          },
          { status: 400 }
        );
      }

      const uploadDirectory = path.join(
        process.cwd(),
        "public",
        "uploads",
        "branding"
      );

      await mkdir(uploadDirectory, { recursive: true });

      const filename = `company-logo.${extension}`;

      const filePath = path.join(uploadDirectory, filename);

      const buffer = Buffer.from(await logo.arrayBuffer());

      await writeFile(filePath, buffer);

      logoUrl = `/uploads/branding/${filename}`;
    }

    const existingConfig = await getInstallationConfig();

    await saveInstallationConfig({
      ...existingConfig,

      installationCompleted: true,
      installedAt: new Date().toISOString(),

      companyName,
      companyDescription,
      companyWebsite,

      logoUrl,
      faviconUrl: "",

      primaryColor,
      secondaryColor,

      welcomeMessage,
      adminEmail,
    });

    return NextResponse.json({
      success: true,
      message: "Installation completed successfully.",
      redirectTo: "/login",
    });
  } catch (error) {
    console.error("Installation setup failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Installation failed. Please check your server configuration.",
      },
      { status: 500 }
    );
  }
}