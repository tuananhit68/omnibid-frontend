"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  OrderChatEvent,
  OrderChatMessage,
  OrderChatResponse,
} from "@/lib/api/contract";
import { ApiError } from "@/lib/api/types";
import { useSession } from "@/lib/auth/session";
import { useOrderChatChannel } from "@/lib/ws";
import {
  getOrderChatMessages,
  markOrderChatRead,
  sendOrderChatMessage,
} from "./api";
import { chatConversationKeys } from "./conversations-hooks";
import type { OrderChatMode } from "./types";
import { applyMessagesReadToCache, mergeOrderChatMessages } from "./utils";

export const orderChatKeys = {
  all: ["order-chat"] as const,
  detail: (orderId: number) => ["order-chat", orderId] as const,
};

const READ_DEBOUNCE_MS = 400;
const PAGE_SIZE = 50;

export function useOrderChat(orderId: number, mode: OrderChatMode) {
  const { user, isAuthenticated, ready } = useSession();
  const queryClient = useQueryClient();
  const [loadingOlder, setLoadingOlder] = useState(false);
  const readTimerRef = useRef<number | null>(null);
  const lastReadMarkedIdRef = useRef<number>(0);

  const enabled = ready && isAuthenticated && orderId > 0;
  const currentUserId = user?.id ?? null;

  const query = useQuery({
    queryKey: orderChatKeys.detail(orderId),
    queryFn: () => getOrderChatMessages(orderId, { size: PAGE_SIZE }),
    enabled,
    staleTime: 15_000,
  });

  const scheduleMarkRead = useCallback(() => {
    if (mode !== "participant" || !enabled) return;
    if (typeof document !== "undefined" && document.visibilityState !== "visible") {
      return;
    }

    if (readTimerRef.current !== null) {
      window.clearTimeout(readTimerRef.current);
    }
    readTimerRef.current = window.setTimeout(() => {
      readTimerRef.current = null;
      void markOrderChatRead(orderId)
        .then((res) => {
          if (res.updatedCount > 0) {
            queryClient.setQueryData<OrderChatResponse>(
              orderChatKeys.detail(orderId),
              (prev) => (prev ? { ...prev, unreadCount: 0 } : prev)
            );
            void queryClient.invalidateQueries({
              queryKey: chatConversationKeys.all,
            });
          }
        })
        .catch(() => {
          // Không làm gián đoạn trải nghiệm chat nếu lỗi mạng khi đánh dấu đã đọc
        });
    }, READ_DEBOUNCE_MS);
  }, [enabled, mode, orderId, queryClient]);

  useEffect(() => {
    return () => {
      if (readTimerRef.current !== null) {
        window.clearTimeout(readTimerRef.current);
      }
    };
  }, []);

  // Đánh dấu đã đọc khi mở phòng chat có tin nhắn chưa đọc từ đối phương (chỉ participant)
  useEffect(() => {
    if (mode !== "participant" || !query.data || !currentUserId) return;
    const unreadFromOther = query.data.messages.filter(
      (m) => m.senderId !== currentUserId && !m.readAt
    );
    if (unreadFromOther.length === 0) return;
    const maxUnreadId = unreadFromOther[unreadFromOther.length - 1].id;
    if (maxUnreadId <= lastReadMarkedIdRef.current) return;
    lastReadMarkedIdRef.current = maxUnreadId;
    scheduleMarkRead();
  }, [mode, query.data, currentUserId, scheduleMarkRead]);

  const handleChatEvent = useCallback(
    (event: OrderChatEvent) => {
      if (event.orderId !== orderId) return;

      if (event.type === "MESSAGE_SENT" && event.message) {
        const incoming = event.message;
        queryClient.setQueryData<OrderChatResponse>(
          orderChatKeys.detail(orderId),
          (prev) => {
            if (!prev) return prev;
            const existed = prev.messages.some((m) => m.id === incoming.id);
            return {
              ...prev,
              orderStatus: event.orderStatus ?? prev.orderStatus,
              totalCount: existed ? prev.totalCount : prev.totalCount + 1,
              unreadCount:
                !existed &&
                mode === "participant" &&
                currentUserId !== null &&
                incoming.senderId !== currentUserId
                  ? prev.unreadCount + 1
                  : prev.unreadCount,
              messages: mergeOrderChatMessages(prev.messages, [incoming]),
            };
          }
        );

        if (
          mode === "participant" &&
          currentUserId !== null &&
          incoming.senderId !== currentUserId
        ) {
          scheduleMarkRead();
        }
        void queryClient.invalidateQueries({
          queryKey: chatConversationKeys.all,
        });
        return;
      }

      if (event.type === "MESSAGES_READ") {
        if (event.updatedCount !== undefined && event.updatedCount !== null && event.updatedCount <= 0) {
          return;
        }
        const readAt = event.readAt ?? new Date().toISOString();
        queryClient.setQueryData<OrderChatResponse>(
          orderChatKeys.detail(orderId),
          (prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              orderStatus: event.orderStatus ?? prev.orderStatus,
              unreadCount:
                event.readerId != null && event.readerId === currentUserId
                  ? 0
                  : prev.unreadCount,
              messages: applyMessagesReadToCache(
                prev.messages,
                event.readerId,
                readAt
              ),
            };
          }
        );
        if (event.readerId != null && event.readerId === currentUserId) {
          void queryClient.invalidateQueries({
            queryKey: chatConversationKeys.all,
          });
        }
        return;
      }

      if (event.type === "CHAT_CLOSED") {
        queryClient.setQueryData<OrderChatResponse>(
          orderChatKeys.detail(orderId),
          (prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              isOpen: false,
              orderStatus: event.orderStatus ?? prev.orderStatus,
              closedReason: event.closedReason ?? prev.closedReason,
            };
          }
        );
        void queryClient.invalidateQueries({
          queryKey: chatConversationKeys.all,
        });
      }
    },
    [currentUserId, mode, orderId, queryClient, scheduleMarkRead]
  );

  const handleReconnect = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: orderChatKeys.detail(orderId),
    });
  }, [orderId, queryClient]);

  useOrderChatChannel(orderId, handleChatEvent, {
    enabled,
    onReconnect: handleReconnect,
  });

  const loadOlder = useCallback(async () => {
    const current = queryClient.getQueryData<OrderChatResponse>(
      orderChatKeys.detail(orderId)
    );
    if (!current || !current.hasMore || loadingOlder) return;

    const beforeId =
      current.nextBeforeId ?? current.messages[0]?.id ?? undefined;
    if (!beforeId) return;

    setLoadingOlder(true);
    try {
      const older = await getOrderChatMessages(orderId, {
        beforeId,
        size: PAGE_SIZE,
      });
      queryClient.setQueryData<OrderChatResponse>(
        orderChatKeys.detail(orderId),
        (prev) => {
          if (!prev) return older;
          return {
            ...prev,
            hasMore: older.hasMore,
            nextBeforeId: older.nextBeforeId,
            messages: mergeOrderChatMessages(prev.messages, older.messages),
          };
        }
      );
    } finally {
      setLoadingOlder(false);
    }
  }, [loadingOlder, orderId, queryClient]);

  return {
    ...query,
    currentUserId,
    loadingOlder,
    loadOlder,
    markRead: scheduleMarkRead,
  };
}

export type SendOrderChatPayload =
  | string
  | { content: string; attachmentIds?: number[] };

export function useSendOrderChatMessage(orderId: number) {
  const queryClient = useQueryClient();

  return useMutation<OrderChatMessage, unknown, SendOrderChatPayload>({
    mutationFn: (payload) =>
      typeof payload === "string"
        ? sendOrderChatMessage(orderId, payload)
        : sendOrderChatMessage(orderId, payload.content, payload.attachmentIds),
    onSuccess: (created) => {
      queryClient.setQueryData<OrderChatResponse>(
        orderChatKeys.detail(orderId),
        (prev) => {
          if (!prev) return prev;
          const existed = prev.messages.some((m) => m.id === created.id);
          return {
            ...prev,
            totalCount: existed ? prev.totalCount : prev.totalCount + 1,
            messages: mergeOrderChatMessages(prev.messages, [created]),
          };
        }
      );
      void queryClient.invalidateQueries({
        queryKey: chatConversationKeys.all,
      });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === "ORDER_CHAT_CLOSED") {
        queryClient.setQueryData<OrderChatResponse>(
          orderChatKeys.detail(orderId),
          (prev) => (prev ? { ...prev, isOpen: false } : prev)
        );
      }
    },
  });
}
