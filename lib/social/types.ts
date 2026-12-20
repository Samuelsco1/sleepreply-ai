export type SocialChannel =
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "telegram"
  | "twitter"
  | "tiktok";

export type SendMessageInput = {
  channel: SocialChannel;
  /** Platform-specific recipient ID, phone number, chat ID, or user ID. */
  recipientId: string;
  text: string;
  /** Provider access token or bot token. Keep credentials server-side. */
  accessToken: string;
  /** Provider account/page/business phone ID or bot token where adapter expects it. */
  externalAccountId: string;
  /** Optional API version override for providers such as Meta. */
  apiVersion?: string;
};

export type SendMessageResult = {
  providerMessageId?: string;
  providerResponse: unknown;
};

export class SocialApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public providerResponse?: unknown
  ) {
    super(message);
    this.name = "SocialApiError";
  }
}
