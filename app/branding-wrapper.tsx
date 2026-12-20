"use client";

import { useEffect, useState, type ReactNode } from "react";

import BrandingProvider from "@/app/branding-provider";
import BrandingHead from "@/app/branding-head";

import {
  DEFAULT_BRANDING,
  type InstallationBranding,
} from "@/lib/installation/branding-types";

interface BrandingApiResponse {
  success: boolean;
  branding?: Partial<InstallationBranding>;
  installationCompleted?: boolean;
  error?: string;
}

interface BrandingWrapperProps {
  children: ReactNode;
}

export default function BrandingWrapper({
  children,
}: BrandingWrapperProps) {
  const [branding, setBranding] =
    useState<InstallationBranding>(DEFAULT_BRANDING);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadBranding() {
      try {
        const response = await fetch("/api/branding", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error(
            `Branding request failed with status ${response.status}`
          );
        }

        const result: BrandingApiResponse =
          await response.json();

        if (!result.success || !result.branding) {
          throw new Error(
            result.error ||
              "Branding configuration was not returned."
          );
        }

        if (!active) return;

        const data = result.branding;

        setBranding({
          companyName:
            data.companyName?.trim() ||
            DEFAULT_BRANDING.companyName,

          companyDescription:
            data.companyDescription?.trim() ||
            DEFAULT_BRANDING.companyDescription,

          companyWebsite:
            data.companyWebsite ||
            DEFAULT_BRANDING.companyWebsite,

          logoUrl:
            data.logoUrl ||
            DEFAULT_BRANDING.logoUrl,

          faviconUrl:
            data.faviconUrl ||
            DEFAULT_BRANDING.faviconUrl,

          primaryColor:
            data.primaryColor ||
            DEFAULT_BRANDING.primaryColor,

          secondaryColor:
            data.secondaryColor ||
            DEFAULT_BRANDING.secondaryColor,

          welcomeMessage:
            data.welcomeMessage ||
            DEFAULT_BRANDING.welcomeMessage,

          adminEmail:
            data.adminEmail ||
            DEFAULT_BRANDING.adminEmail,
        });
      } catch (error) {
        console.error("Branding load failed:", error);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadBranding();

    return () => {
      active = false;
    };
  }, []);

  return (
    <BrandingProvider branding={branding} loading={loading}>
      <BrandingHead />
      {children}
    </BrandingProvider>
  );
}