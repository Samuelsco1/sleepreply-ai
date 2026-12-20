import { NextResponse } from "next/server";
import { getInstallationConfig } from "@/lib/installation/config";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const config = await getInstallationConfig();

    const branding = {
      companyName: config.companyName,
      companyDescription: config.companyDescription,
      companyWebsite: config.companyWebsite,
      logoUrl: config.logoUrl,
      faviconUrl: config.faviconUrl,
      primaryColor: config.primaryColor,
      secondaryColor: config.secondaryColor,
      welcomeMessage: config.welcomeMessage,
      adminEmail: config.adminEmail,
    };

    return NextResponse.json(
      {
        success: true,
        branding,
        installationCompleted: config.installationCompleted,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch (error) {
    console.error("Branding configuration retrieval failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Branding configuration is unavailable.",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}