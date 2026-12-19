"use client";

import { useEffect, useState } from "react";

export interface InstallationBranding {
  companyName: string;
  companyDescription: string;
  companyWebsite: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  secondaryColor: string;
  welcomeMessage: string;
}

const DEFAULT_BRANDING: InstallationBranding = {
  companyName: "SleepReply AI",
  companyDescription: "AI Sales and Customer Automation",
  companyWebsite: "",
  logoUrl: "",
  faviconUrl: "",
  primaryColor: "#7054F6",
  secondaryColor: "#5B3EE4",
  welcomeMessage: "Welcome! How can we help your business today?",
};

interface BrandingApiResponse {
  success: boolean;
  branding?: Partial<InstallationBranding>;
  error?: string;
}

export function useBranding() {
  const [branding, setBranding] =
    useState<InstallationBranding>(DEFAULT_BRANDING);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadBranding() {
      try {
        const response = await fetch("/api/branding", {
          method: "GET",
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Failed to fetch branding configuration.");
        }

        const data: BrandingApiResponse = await response.json();

        if (!data.success || !data.branding) {
          throw new Error(data.error || "Branding configuration unavailable.");
        }

        if (isMounted) {
          setBranding({
            companyName:
              data.branding.companyName || DEFAULT_BRANDING.companyName,

            companyDescription:
              data.branding.companyDescription ||
              DEFAULT_BRANDING.companyDescription,

            companyWebsite:
              data.branding.companyWebsite ||
              DEFAULT_BRANDING.companyWebsite,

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

            welcomeMessage:
              data.branding.welcomeMessage ||
              DEFAULT_BRANDING.welcomeMessage,
          });
        }
      } catch (error) {
        console.error("Failed to load branding:", error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadBranding();

    return () => {
      isMounted = false;
    };
  }, []);

  return {
    branding,
    loading,
  };
}