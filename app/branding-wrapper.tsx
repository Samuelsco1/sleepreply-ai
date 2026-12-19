"use client";

import { useEffect, useState } from "react";
import BrandingProvider from "./branding-provider";
import BrandingHead from "./branding-head";

interface BrandingConfig {
  companyName: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  secondaryColor: string;
}

const DEFAULT_BRANDING: BrandingConfig = {
  companyName: "SleepReply AI",
  logoUrl: "",
  faviconUrl: "",
  primaryColor: "#7054F6",
  secondaryColor: "#5B3EE4",
};

export default function BrandingWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const [branding, setBranding] =
    useState<BrandingConfig>(DEFAULT_BRANDING);

  useEffect(() => {
    let isMounted = true;

    async function loadBranding() {
      try {
        const response = await fetch("/api/branding", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Failed to load branding.");
        }

        const data = await response.json();

        if (data.success && data.branding && isMounted) {
          setBranding({
            companyName:
              data.branding.companyName || DEFAULT_BRANDING.companyName,

            logoUrl:
              data.branding.logoUrl || DEFAULT_BRANDING.logoUrl,

            faviconUrl:
              data.branding.faviconUrl || DEFAULT_BRANDING.faviconUrl,

            primaryColor:
              data.branding.primaryColor ||
              DEFAULT_BRANDING.primaryColor,

            secondaryColor:
              data.branding.secondaryColor ||
              DEFAULT_BRANDING.secondaryColor,
          });
        }
      } catch (error) {
        console.error("Failed to load application branding:", error);
      }
    }

    loadBranding();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <BrandingProvider
      primaryColor={branding.primaryColor}
      secondaryColor={branding.secondaryColor}
    >
      <BrandingHead />
      {children}
    </BrandingProvider>
  );
}