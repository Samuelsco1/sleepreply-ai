"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  type ReactNode,
} from "react";

import {
  DEFAULT_BRANDING,
  type InstallationBranding,
} from "@/lib/installation/branding-types";

interface BrandingContextValue {
  branding: InstallationBranding;
  loading: boolean;
}

const BrandingContext = createContext<BrandingContextValue>({
  branding: DEFAULT_BRANDING,
  loading: true,
});

interface BrandingProviderProps {
  branding: InstallationBranding;
  loading?: boolean;
  children: ReactNode;
}

export default function BrandingProvider({
  branding,
  loading = false,
  children,
}: BrandingProviderProps) {
  useEffect(() => {
    const root = document.documentElement;

    root.style.setProperty(
      "--brand-primary",
      branding.primaryColor
    );

    root.style.setProperty(
      "--brand-secondary",
      branding.secondaryColor
    );

    root.style.setProperty(
      "--brand-primary-hover",
      branding.secondaryColor
    );
  }, [branding.primaryColor, branding.secondaryColor]);

  return (
    <BrandingContext.Provider value={{ branding, loading }}>
      {children}
    </BrandingContext.Provider>
  );
}

export function useBrandingContext() {
  return useContext(BrandingContext);
}