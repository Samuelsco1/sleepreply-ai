import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm" as const;
const IV_BYTES = 12;
const TAG_BYTES = 16;
const PREFIX = "srenc:v1:";

function encryptionKey(): Buffer {
  const encoded = process.env.CHANNEL_TOKEN_ENCRYPTION_KEY?.trim();
  if (!encoded) throw new Error("Missing CHANNEL_TOKEN_ENCRYPTION_KEY environment variable.");

  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32 || key.toString("base64") !== encoded) {
    throw new Error("CHANNEL_TOKEN_ENCRYPTION_KEY must be canonical base64 for exactly 32 random bytes.");
  }
  return key;
}

export function isEncryptedChannelToken(value: string | null | undefined): boolean {
  return typeof value === "string" && value.startsWith(PREFIX);
}

/** Encrypt a provider access token before database storage. Server-only. */
export function encryptChannelToken(token: string): string {
  if (typeof token !== "string" || token.length === 0 || token.trim().length === 0) {
    throw new Error("Cannot encrypt an empty channel token.");
  }

  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, encryptionKey(), iv, { authTagLength: TAG_BYTES });
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return PREFIX + Buffer.concat([iv, authTag, ciphertext]).toString("base64");
}

/** Decrypt a database token immediately before a provider API call. Server-only. */
export function decryptChannelToken(stored: string): string {
  if (typeof stored !== "string" || stored.length === 0) {
    throw new Error("Stored channel token is empty or invalid.");
  }

  if (!isEncryptedChannelToken(stored)) {
    if (process.env.CHANNEL_TOKEN_ALLOW_LEGACY_PLAINTEXT === "true") return stored;
    throw new Error("Legacy plaintext channel token detected. Encrypt existing tokens before disabling legacy mode.");
  }

  const encodedPayload = stored.slice(PREFIX.length);
  const payload = Buffer.from(encodedPayload, "base64");
  if (payload.toString("base64") !== encodedPayload || payload.length < IV_BYTES + TAG_BYTES + 1) {
    throw new Error("Encrypted channel token payload is malformed.");
  }

  const iv = payload.subarray(0, IV_BYTES);
  const tag = payload.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
  const ciphertext = payload.subarray(IV_BYTES + TAG_BYTES);
  const decipher = createDecipheriv(ALGORITHM, encryptionKey(), iv, { authTagLength: TAG_BYTES });
  decipher.setAuthTag(tag);
  // GCM authentication is verified by final(); errors must propagate.
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}
