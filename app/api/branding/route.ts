import { NextResponse } from "next/server";
import { getInstallationConfig } from "@/lib/installation/config";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await getInstallationConfig();
    return NextResponse.json(
      {
        companyName: config.companyName,
        companyDescription: config.companyDescription,
        companyWebsite: config.companyWebsite,
        logoUrl: config.logoUrl,
        faviconUrl: config.faviconUrl,
        primaryColor: config.primaryColor,
        secondaryColor: config.secondaryColor,
        welcomeMessage: config.welcomeMessage,
        installationCompleted: config.installationCompleted,
      },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (error) {
    console.error("Branding config retrieval failed:", error);
    return NextResponse.json(
      { error: "Branding configuration is unavailable." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
