import { getBranding } from "@/lib/installation/branding";

export async function getBrandingTheme() {
  const branding = await getBranding();

  return {
    branding,
    cssVariables: {
      "--brand-primary": branding.primaryColor,
      "--brand-secondary": branding.secondaryColor,
    } as React.CSSProperties,
  };
}