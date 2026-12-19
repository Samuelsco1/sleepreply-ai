import { NextResponse } from "next/server";
import { getBranding } from "@/lib/installation/branding";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const branding = await getBranding();

    // Return only public branding information.
    const publicBranding = {
      companyName: branding.companyName,
      companyDescription: branding.companyDescription,
      companyWebsite: branding.companyWebsite,
      logoUrl: branding.logoUrl,
      faviconUrl: branding.faviconUrl,
      primaryColor: branding.primaryColor,
      secondaryColor: branding.secondaryColor,
      welcomeMessage: branding.welcomeMessage,
    };

    return NextResponse.json(
      {
        success: true,
        branding: publicBranding,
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
    console.error("Public branding API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to load branding configuration.",
      },
      { status: 500 }
    );
  }
}