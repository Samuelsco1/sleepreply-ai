import { NextRequest, NextResponse } from "next/server";

import {
  DEFAULT_INSTALLATION_CONFIG,
  getInstallationConfig,
  saveInstallationConfig,
} from "@/lib/installation/config";

import fs from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

const MAX_LOGO_SIZE = 2 * 1024 * 1024;

const ALLOWED_LOGO_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
];

function validColor(color: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(color);
}

export async function GET() {
  const config = await getInstallationConfig();

  return NextResponse.json({
    installationCompleted: config.installationCompleted,
    config,
  });
}

export async function POST(request: NextRequest) {
  try {
    const existingConfig = await getInstallationConfig();

    if (existingConfig.installationCompleted) {
      return NextResponse.json(
        {
          error: "Installation has already been completed.",
        },
        {
          status: 403,
        }
      );
    }

    const formData = await request.formData();

    const companyName = String(
      formData.get("companyName") || ""
    ).trim();

    const companyDescription = String(
      formData.get("companyDescription") || ""
    ).trim();

    const companyWebsite = String(
      formData.get("companyWebsite") || ""
    ).trim();

    const primaryColor = String(
      formData.get("primaryColor") || "#7054F6"
    );

    const secondaryColor = String(
      formData.get("secondaryColor") || "#5B3EE4"
    );

    const welcomeMessage = String(
      formData.get("welcomeMessage") || ""
    ).trim();

    const adminEmail = String(
      formData.get("adminEmail") || ""
    ).trim();

    const logo = formData.get("logo");

    if (!companyName || companyName.length > 100) {
      return NextResponse.json(
        {
          error: "Enter a valid company name.",
        },
        {
          status: 400,
        }
      );
    }

    if (!adminEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
      return NextResponse.json(
        {
          error: "Enter a valid administrator email.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !validColor(primaryColor) ||
      !validColor(secondaryColor)
    ) {
      return NextResponse.json(
        {
          error: "Please choose valid brand colors.",
        },
        {
          status: 400,
        }
      );
    }

    let logoUrl = existingConfig.logoUrl;

    if (logo instanceof File && logo.size > 0) {
      if (logo.size > MAX_LOGO_SIZE) {
        return NextResponse.json(
          {
            error: "Logo must be smaller than 2MB.",
          },
          {
            status: 400,
          }
        );
      }

      if (!ALLOWED_LOGO_TYPES.includes(logo.type)) {
        return NextResponse.json(
          {
            error: "Unsupported logo format.",
          },
          {
            status: 400,
          }
        );
      }

      const extensionMap: Record<string, string> = {
        "image/png": "png",
        "image/jpeg": "jpg",
        "image/webp": "webp",
        "image/svg+xml": "svg",
      };

      const extension = extensionMap[logo.type];

      const uploadDirectory = path.join(
        process.cwd(),
        "public",
        "uploads",
        "branding"
      );

      await fs.mkdir(uploadDirectory, {
        recursive: true,
      });

      const filePath = path.join(
        uploadDirectory,
        `company-logo.${extension}`
      );

      const buffer = Buffer.from(await logo.arrayBuffer());

      await fs.writeFile(filePath, buffer);

      logoUrl = `/uploads/branding/company-logo.${extension}`;
    }

    const newConfig = {
      ...DEFAULT_INSTALLATION_CONFIG,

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
    };

    await saveInstallationConfig(newConfig);

    return NextResponse.json({
      success: true,
      message: "Installation configuration saved.",
      redirectTo: "/login",
    });
  } catch (error) {
    console.error("Installation setup error:", error);

    return NextResponse.json(
      {
        error: "Unable to complete installation.",
      },
      {
        status: 500,
      }
    );
  }
}