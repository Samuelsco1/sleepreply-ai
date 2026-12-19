"use client";

import { useEffect } from "react";

interface BrandingProviderProps {
  primaryColor: string;
  secondaryColor: string;
  children: React.ReactNode;
}

export default function BrandingProvider({
  primaryColor,
  secondaryColor,
  children,
}: BrandingProviderProps) {
  useEffect(() => {
    const root = document.documentElement;

    root.style.setProperty("--brand-primary", primaryColor);
    root.style.setProperty("--brand-secondary", secondaryColor);
    root.style.setProperty("--brand-primary-hover", secondaryColor);
  }, [primaryColor, secondaryColor]);

  return <>{children}</>;
}