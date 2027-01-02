"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  SupportChatEvent,
  SupportChatMessage,
  SupportChatThread,
} from "@/lib/api/contract";
import { useSession } from "@/lib/auth/session";
import {
  useAdminSupportInboxChannel,
  useSupportChatChannel,
} from "@/lib/ws";
import {
  getAdminSupportConversations,
  getAdminSupportUserThread,
  getMySupportThread,
  markAdminSupportRead,
  markMySupportRead,
  searchAdminSupportUsers,
  sendAdminSupportMessage,
  sendMySupportMessage,
  type AdminSupportFilter,
} from "./support-api";

export const supportChatKeys = {
  all: ["support-chat"] as const,
  myThread: () => ["support-chat", "me"] as const,
  adminConversations: (filter?: AdminSupportFilter, keyword?: string) =>
    ["support-chat", "admin-conversations", filter ?? "all", keyword ?? ""] as const,
  adminConversationsRoot: () => ["support-chat", "admin-conversations"] as const,
  adminUsers: (keyword: string) =>
    ["support-chat", "admin-users", keyword] as const,
  adminThread: (userId: number) =>
    ["support-chat", "admin-thread", userId] as const,
};

const PAGE_SIZE = 50;
const READ_DEBOUNCE_MS = 400;

function mergeSupportMessages(
  existing: SupportChatMessage[],
  incoming: SupportChatMessage[]
): SupportChatMessage[] {
  const map = new Map<number, SupportChatMessage>();
  for (const m of existing) map.set(m.id, m);
  for (const m of incoming) {
    const prev = map.get(m.id);
    map.set(m.id, prev ? { ...prev, ...m } : m);
  }
  return Array.from(map.values()).sort((a, b) => {
    const diff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
    return diff !== 0 ? diff : a.id - b.id;
  });
}

export function useMySupportThreadSummary(enabled: boolean) {
  const { isAuthenticated, isAdmin, ready } = useSession();
  return useQuery({
    queryKey: supportChatKeys.myThread(),
    queryFn: () => getMySupportThread({ size: PAGE_SIZE }),
    enabled: ready && isAuthenticated && !isAdmin && enabled,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

export function useAdminSupportConversations(
  filter: AdminSupportFilter,
  keyword: string,
  enabled: boolean
) {
  const { isAuthenticated, isAdmin, ready } = useSession();
  return useQuery({
    queryKey: supportChatKeys.adminConversations(filter, keyword),
    queryFn: () => getAdminSupportConversations({ filter, keyword, size: 30 }),
    enabled: ready && isAuthenticated && isAdmin && enabled,
    staleTime: 20_000,
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useAdminSupportUserSearch(keyword: string, enabled: boolean) {
  const { isAuthenticated, isAdmin, ready } = useSession();
  const trimmed = keyword.trim();
  return useQuery({
    queryKey: supportChatKeys.adminUsers(trimmed),
    queryFn: () => searchAdminSupportUsers(trimmed, 15),
    enabled: ready && isAuthenticated && isAdmin && enabled && trimmed.length > 0,
    staleTime: 15_000,
    placeholderData: keepPreviousData,
  });
}

export function useAdminSupportInboxRealtime(enabled: boolean): void {
  const queryClient = useQueryClient();

  const handleEvent = useCallback(
    (event: SupportChatEvent) => {
      void queryClient.invalidateQueries({
        queryKey: supportChatKeys.adminConversationsRoot(),
      });
      if (event.userId) {
        void queryClient.invalidateQueries({
          queryKey: supportChatKeys.adminThread(event.userId),
        });
      }
    },
    [queryClient]
  );

  const handleReconnect = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: supportChatKeys.adminConversationsRoot(),
    });
  }, [queryClient]);

  useAdminSupportInboxChannel(handleEvent, {
    enabled,
    onReconnect: handleReconnect,
  });
}

export function useSupportThread(targetUserId: number, isAdminView: boolean) {
  const { user, isAuthenticated, ready } = useSession();
  const queryClient = useQueryClient();
  const [loadingOlder, setLoadingOlder] = useState(false);
  const readTimerRef = useRef<number | null>(null);
  const lastReadMarkedIdRef = useRef(0);

  const enabled = ready && isAuthenticated && targetUserId > 0;
  const queryKey = isAdminView
    ? supportChatKeys.adminThread(targetUserId)
    : supportChatKeys.myThread();

  const query = useQuery({
    queryKey,
    queryFn: () =>
      isAdminView
        ? getAdminSupportUserThread(targetUserId, { size: PAGE_SIZE })
        : getMySupportThread({ size: PAGE_SIZE }),
    enabled,
    staleTime: 15_000,
  });

  const scheduleMarkRead = useCallback(() => {
    if (!enabled) return;
    if (
      typeof document !== "undefined" &&
      document.visibilityState !== "visible"
    ) {
      return;
    }
    if (readTimerRef.current !== null) {
      window.clearTimeout(readTimerRef.current);
    }
    readTimerRef.current = window.setTimeout(() => {
      readTimerRef.current = null;
      const promise = isAdminView
        ? markAdminSupportRead(targetUserId)
        : markMySupportRead();
      void promise
        .then((res) => {
          if (res.updatedCount > 0) {
            queryClient.setQueryData<SupportChatThread>(queryKey, (prev) =>
              prev ? { ...prev, unreadCount: 0 } : prev
            );
            void queryClient.invalidateQueries({
              queryKey: isAdminView
                ? supportChatKeys.adminConversationsRoot()
                : supportChatKeys.myThread(),
            });
          }
        })
        .catch(() => {
          // ignore read error
        });
    }, READ_DEBOUNCE_MS);
  }, [enabled, isAdminView, queryClient, queryKey, targetUserId]);

  useEffect(() => {
    return () => {
      if (readTimerRef.current !== null) {
        window.clearTimeout(readTimerRef.current);
      }
    };
  }, []);

  // Đánh dấu đã đọc khi có tin mới từ đối phương
  useEffect(() => {
    if (!query.data) return;
    const incomingRole = isAdminView ? "USER" : "ADMIN";
    const unread = query.data.messages.filter(
      (m) => m.senderRole === incomingRole && !m.readAt
    );
    if (unread.length === 0) return;
    const maxId = unread[unread.length - 1].id;
    if (maxId <= lastReadMarkedIdRef.current) return;
    lastReadMarkedIdRef.current = maxId;
    scheduleMarkRead();
  }, [isAdminView, query.data, scheduleMarkRead]);

  const handleEvent = useCallback(
    (event: SupportChatEvent) => {
      if (event.userId !== targetUserId) return;

      if (event.type === "MESSAGE_SENT" && event.message) {
        const msg = event.message;
        queryClient.setQueryData<SupportChatThread>(queryKey, (prev) => {
          if (!prev) return prev;
          const existed = prev.messages.some((m) => m.id === msg.id);
          return {
            ...prev,
            conversationId: event.conversationId ?? prev.conversationId,
            totalCount: existed ? prev.totalCount : prev.totalCount + 1,
            messages: mergeSupportMessages(prev.messages, [msg]),
          };
        });

        const incomingRole = isAdminView ? "USER" : "ADMIN";
        if (msg.senderRole === incomingRole) {
          scheduleMarkRead();
        }
        void queryClient.invalidateQueries({
          queryKey: isAdminView
            ? supportChatKeys.adminConversationsRoot()
            : supportChatKeys.myThread(),
        });
        return;
      }

      if (event.type === "MESSAGES_READ") {
        const readAt = event.readAt ?? new Date().toISOString();
        const readerRole = event.readerRole;
        queryClient.setQueryData<SupportChatThread>(queryKey, (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            messages: prev.messages.map((m) =>
              !m.readAt && readerRole && m.senderRole !== readerRole
                ? { ...m, readAt }
                : m
            ),
          };
        });
      }
    },
    [isAdminView, queryClient, queryKey, scheduleMarkRead, targetUserId]
  );

  const handleReconnect = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey });
  }, [queryClient, queryKey]);

  useSupportChatChannel(targetUserId, handleEvent, {
    enabled,
    onReconnect: handleReconnect,
  });

  const loadOlder = useCallback(async () => {
    const current = queryClient.getQueryData<SupportChatThread>(queryKey);
    if (!current || !current.hasMore || loadingOlder) return;
    const beforeId = current.nextBeforeId ?? current.messages[0]?.id;
    if (!beforeId) return;

    setLoadingOlder(true);
    try {
      const older = isAdminView
        ? await getAdminSupportUserThread(targetUserId, {
            beforeId,
            size: PAGE_SIZE,
          })
        : await getMySupportThread({ beforeId, size: PAGE_SIZE });
      queryClient.setQueryData<SupportChatThread>(queryKey, (prev) =>
        prev
          ? {
              ...prev,
              hasMore: older.hasMore,
              nextBeforeId: older.nextBeforeId,
              messages: mergeSupportMessages(prev.messages, older.messages),
            }
          : older
      );
    } finally {
      setLoadingOlder(false);
    }
  }, [isAdminView, loadingOlder, queryClient, queryKey, targetUserId]);

  const sendMutation = useMutation<
    SupportChatMessage,
    unknown,
    string | { content: string; attachmentIds?: number[] }
  >({
    mutationFn: (payload) => {
      const content = typeof payload === "string" ? payload : payload.content;
      const attachmentIds =
        typeof payload === "string" ? undefined : payload.attachmentIds;
      return isAdminView
        ? sendAdminSupportMessage(targetUserId, content, attachmentIds)
        : sendMySupportMessage(content, attachmentIds);
    },
    onSuccess: (created) => {
      queryClient.setQueryData<SupportChatThread>(queryKey, (prev) => {
        if (!prev) return prev;
        const existed = prev.messages.some((m) => m.id === created.id);
        return {
          ...prev,
          conversationId: created.conversationId,
          totalCount: existed ? prev.totalCount : prev.totalCount + 1,
          messages: mergeSupportMessages(prev.messages, [created]),
        };
      });
      void queryClient.invalidateQueries({
        queryKey: isAdminView
          ? supportChatKeys.adminConversationsRoot()
          : supportChatKeys.myThread(),
      });
    },
  });

  return {
    ...query,
    currentUserId: user?.id ?? null,
    loadingOlder,
    loadOlder,
    markRead: scheduleMarkRead,
    sendMutation,
  };
}
