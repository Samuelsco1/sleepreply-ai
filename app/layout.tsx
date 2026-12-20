import type { Metadata } from "next";
import "./globals.css";

import BrandingWrapper from "./branding-wrapper";
import { getBranding } from "@/lib/installation/branding";

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getBranding();

  const companyName =
    branding.companyName?.trim() || "SleepReply AI";

  const companyDescription =
    branding.companyDescription?.trim() ||
    "AI Sales and Customer Automation";

  const companyWebsite =
    branding.companyWebsite?.trim() || undefined;

  const logoUrl =
    branding.logoUrl?.trim() || undefined;

  return {
    title: {
      default: companyName,
      template: `%s | ${companyName}`,
    },

    description: companyDescription,

    applicationName: companyName,

    keywords: [
      companyName,
      "AI automation",
      "customer support",
      "sales automation",
      "business messaging",
      "AI assistant",
    ],

    metadataBase: companyWebsite
      ? new URL(companyWebsite)
      : undefined,

    openGraph: {
      title: companyName,
      description: companyDescription,
      siteName: companyName,
      type: "website",
      images: logoUrl ? [logoUrl] : undefined,
    },

    twitter: {
      card: "summary_large_image",
      title: companyName,
      description: companyDescription,
      images: logoUrl ? [logoUrl] : undefined,
    },

    icons: branding.faviconUrl
      ? {
          icon: branding.faviconUrl,
          shortcut: branding.faviconUrl,
          apple: branding.faviconUrl,
        }
      : undefined,
  };
}

export async function generateViewport() {
  const branding = await getBranding();

  return {
    themeColor: branding.primaryColor || "#7054F6",
    width: "device-width" as const,
    initialScale: 1,
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <BrandingWrapper>
          {children}
        </BrandingWrapper>
      </body>
    </html>
  );
}