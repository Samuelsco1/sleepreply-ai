"use client";

import { useBrandingContext } from "@/app/branding-provider";

export {
  DEFAULT_BRANDING,
  type InstallationBranding,
} from "@/lib/installation/branding-types";

export function useBranding() {
  return useBrandingContext();
}