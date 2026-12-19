import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { encryptChannelToken } from "@/lib/security/channel-token-crypto";

export const SUPPORTED_CONNECTED_CHANNELS = [
  "whatsapp", "instagram", "facebook", "telegram", "email", "website", "x", "tiktok",
] as const;

export type ConnectedChannel = (typeof SUPPORTED_CONNECTED_CHANNELS)[number];

export type SaveConnectedChannelInput = {
  channel: ConnectedChannel;
  accountName: string;
  /** WhatsApp phone-number ID, Meta Page/Instagram account ID, or Telegram bot ID/username. */
  externalAccountId: string;
  /** Raw provider credential received from a verified OAuth/bot setup flow. */
  accessToken: string;
  tokenExpiresAt?: string | null;
  providerMetadata?: Record<string, unknown>;
};

/**
 * Save a validated channel credential using the project's actual column names.
 * Call only from a server route/action after provider OAuth/account validation.
 * This helper verifies workspace ownership and encrypts the token before storage.
 */
export async function saveConnectedChannelToken(
  workspaceId: string,
  input: SaveConnectedChannelInput
) {
  if (!workspaceId?.trim()) throw new Error("Workspace ID is required.");
  if (!SUPPORTED_CONNECTED_CHANNELS.includes(input.channel)) throw new Error("Unsupported channel.");
  if (!input.accountName?.trim()) throw new Error("Account name is required.");
  if (!input.externalAccountId?.trim()) throw new Error("Channel account ID is required.");
  if (!input.accessToken?.trim()) throw new Error("Access token is required.");

  if (input.tokenExpiresAt && Number.isNaN(Date.parse(input.tokenExpiresAt))) {
    throw new Error("tokenExpiresAt must be a valid ISO date string.");
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) throw new Error("Sign in is required to connect a channel.");

  const { data: workspace, error: workspaceError } = await supabase
    .from("workspaces")
    .select("id")
    .eq("id", workspaceId)
    .eq("owner_id", authData.user.id)
    .maybeSingle();

  if (workspaceError) throw new Error("Could not verify workspace ownership.");
  if (!workspace) throw new Error("You are not authorized to connect a channel to this workspace.");

  const encryptedToken = encryptChannelToken(input.accessToken);
  const { data, error } = await supabase
    .from("connected_channels")
    .upsert({
      workspace_id: workspaceId,
      channel: input.channel,
      channel_account_id: input.externalAccountId.trim(),
      account_name: input.accountName.trim(),
      access_token_encrypted: encryptedToken,
      is_connected: true,
      is_enabled: true,
      token_expires_at: input.tokenExpiresAt || null,
      last_verified_at: new Date().toISOString(),
      connection_error: null,
      provider_metadata: input.providerMetadata || {},
    }, {
      onConflict: "workspace_id,channel,channel_account_id",
    })
    .select("id,workspace_id,channel,channel_account_id,account_name,is_connected,is_enabled,created_at,token_expires_at,last_verified_at,connection_error,provider_metadata")
    .single();

  if (error) {
    // Do not log or return credential-bearing DB payloads.
    throw new Error(`Could not save connected channel (${error.code || "database error"}).`);
  }
  return data;
}
