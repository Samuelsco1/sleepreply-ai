"use client";

import { useEffect } from "react";
import { useBranding } from "@/lib/installation/use-branding";

export default function BrandingHead() {
  const { branding, loading } = useBranding();

  useEffect(() => {
    if (loading) return;

    const companyName =
      branding.companyName?.trim() || "SleepReply AI";

    const description =
      branding.companyDescription?.trim() ||
      "AI Sales and Customer Automation";

    document.title = companyName;

    const updateMeta = (
      name: string,
      content: string
    ) => {
      let element = document.querySelector<HTMLMetaElement>(
        `meta[name="${name}"]`
      );

      if (!element) {
        element = document.createElement("meta");
        element.name = name;
        document.head.appendChild(element);
      }

      element.content = content;
    };

    const updateLink = (
      rel: string,
      href: string
    ) => {
      let element = document.querySelector<HTMLLinkElement>(
        `link[rel="${rel}"]`
      );

      if (!element) {
        element = document.createElement("link");
        element.rel = rel;
        document.head.appendChild(element);
      }

      element.href = href;
    };

    updateMeta("description", description);

    updateMeta(
      "theme-color",
      branding.primaryColor || "#7054F6"
    );

    updateMeta("application-name", companyName);

    if (branding.faviconUrl) {
      updateLink("icon", branding.faviconUrl);
    }
  }, [branding, loading]);

  return null;
}