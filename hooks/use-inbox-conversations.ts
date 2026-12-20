"use client";

import { useCallback, useEffect, useState } from "react";

type InboxConversation = {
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

/**
 * Reusable hook for loading real Supabase inbox conversations.
 *
 * Use it inside app/dashboard/inbox/page.tsx:
 * const { conversations, loading, error, refresh } = useInboxConversations();
 */
export function useInboxConversations() {
  const [conversations, setConversations] = useState<InboxConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/inbox/conversations", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      const result = (await response.json()) as InboxApiResponse;

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Unable to load inbox conversations.");
      }

      setConversations(result.conversations ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while loading your inbox."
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