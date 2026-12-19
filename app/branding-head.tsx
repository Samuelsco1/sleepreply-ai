"use client";

import { useEffect } from "react";
import { useBranding } from "@/lib/installation/use-branding";

export default function BrandingHead() {
  const { branding, loading } = useBranding();

  useEffect(() => {
    if (loading) return;

    // Update browser tab title
    document.title = branding.companyName || "SleepReply AI";

    // Update favicon
    let favicon = document.querySelector<HTMLLinkElement>(
      'link[rel="icon"]'
    );

    if (!favicon) {
      favicon = document.createElement("link");
      favicon.rel = "icon";
      document.head.appendChild(favicon);
    }

    favicon.href = branding.faviconUrl || branding.logoUrl || "/favicon.ico";

    // Update theme color for supported browsers
    let themeColor = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );

    if (!themeColor) {
      themeColor = document.createElement("meta");
      themeColor.name = "theme-color";
      document.head.appendChild(themeColor);
    }

    themeColor.content = branding.primaryColor;
  }, [branding, loading]);

  return null;
}