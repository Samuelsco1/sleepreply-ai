import { NextResponse } from "next/server";
import { isInstallationComplete } from "@/lib/installation/config";

export const runtime = "nodejs";

export async function GET() {
  try {
    const installed = await isInstallationComplete();

    return NextResponse.json(
      {
        success: true,
        installed,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("Installation status check failed:", error);

    return NextResponse.json(
      {
        success: false,
        installed: false,
        error: "Unable to check installation status",
      },
      { status: 500 }
    );
  }
}