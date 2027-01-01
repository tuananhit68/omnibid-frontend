"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSession } from "@/lib/auth/session";
import {
  getChatConversations,
  type ChatConversationFilter,
} from "./conversations-api";

export const chatConversationKeys = {
  all: ["me", "chat", "conversations"] as const,
  list: (filter: ChatConversationFilter, size = 30) =>
    ["me", "chat", "conversations", filter, size] as const,
};

export interface UseChatConversationsOptions {
  enabled?: boolean;
  size?: number;
}

export function useChatConversations(
  filter: ChatConversationFilter = "all",
  options: UseChatConversationsOptions = {}
) {
  const { isAuthenticated, isAdmin, ready } = useSession();
  const { enabled = true, size = 30 } = options;
  const isUser = ready && isAuthenticated && !isAdmin;

  return useQuery({
    queryKey: chatConversationKeys.list(filter, size),
    queryFn: () => getChatConversations(filter, size),
    enabled: isUser && enabled,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    placeholderData: keepPreviousData,
  });
}
