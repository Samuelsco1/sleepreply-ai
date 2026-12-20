import "server-only";

import { decryptChannelToken } from "@/lib/security/channel-token-crypto";

/** Resolve a stored token only inside server-side provider code. Never return it to the browser. */
export function getChannelAccessToken(storedToken: string | null | undefined): string {
  if (!storedToken) throw new Error("Connected channel has no access token.");
  return decryptChannelToken(storedToken);
}
