"use client";

import { useCallback, useEffect, useState } from "react";

export type InboxConversation = {
  id: string;
  channel: string | null;
  status: string | null;
  ai_enabled: boolean | null;
  human_takeover: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
  customer: {
    id: string | null;
    name: string;
    email: string | null;
    phone: string | null;
  };
  latestMessage: {
    id: string;
    senderType: string;
    text: string;
    createdAt: string | null;
    deliveryStatus: string | null;
  } | null;
};

type InboxApiResponse = {
  success: boolean;
  conversations?: InboxConversation[];
  error?: string;
};

type TelegramSyncResponse = {
  success: boolean;
  synced?: number;
  error?: string;
};

export function useInboxConversations() {
  const [conversations, setConversations] = useState<InboxConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Sync Telegram chats into Supabase first.
      const telegramResponse = await fetch(
        "/api/telegram-personal/inbox",
        {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }
      );

      const telegramResult =
        (await telegramResponse.json()) as TelegramSyncResponse;

      if (!telegramResponse.ok || !telegramResult.success) {
        console.warn(
          "Telegram sync failed:",
          telegramResult.error || telegramResponse.status
        );
      }

      // Load all conversations after the sync attempt.
      const response = await fetch("/api/inbox/conversations", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      const result = (await response.json()) as InboxApiResponse;

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Unable to load inbox conversations."
        );
      }

      setConversations(result.conversations ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unexpected error loading inbox conversations."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    conversations,
    loading,
    error,
    refresh,
  };
}