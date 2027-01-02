"use client";

import { useEffect, useRef, useState } from "react";
import { getAuctionChannel } from "./index";
import type {
  AuctionEventHandler,
  NotificationEventHandler,
  OrderChatEventHandler,
  SupportChatEventHandler,
  WsConnectionStatus,
} from "./types";

export interface UseAuctionChannelOptions {
  enabled?: boolean;
  onReconnect?: () => void;
}

export interface UseAuctionChannelResult {
  status: WsConnectionStatus;
  showReconnectingBanner: boolean;
}

/**
 * Subscribe vào kênh /topic/auctions/{auctionId} (hoặc mock bus khi NEXT_PUBLIC_API_MODE=mock).
 * Hiện banner "Đang kết nối lại…" khi mất kết nối quá 3 giây.
 */
export function useAuctionChannel(
  auctionId: number | null | undefined,
  onEvent: AuctionEventHandler,
  options: UseAuctionChannelOptions = {}
): UseAuctionChannelResult {
  const { enabled = true, onReconnect } = options;
  const [status, setStatus] = useState<WsConnectionStatus>("idle");
  const [showReconnectingBanner, setShowReconnectingBanner] = useState(false);

  const onEventRef = useRef(onEvent);
  const onReconnectRef = useRef(onReconnect);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    onReconnectRef.current = onReconnect;
  }, [onReconnect]);

  useEffect(() => {
    if (!enabled || !auctionId) return;

    const channel = getAuctionChannel();
    const unsubStatus = channel.onStatusChange(setStatus);
    const unsubAuction = channel.subscribe(
      auctionId,
      (event) => onEventRef.current(event),
      () => onReconnectRef.current?.()
    );

    return () => {
      unsubAuction();
      unsubStatus();
    };
  }, [auctionId, enabled]);

  useEffect(() => {
    if (status !== "reconnecting" && status !== "disconnected") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowReconnectingBanner(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setShowReconnectingBanner(true);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [status]);

  return { status, showReconnectingBanner };
}

export interface UseNotificationChannelOptions {
  enabled?: boolean;
  onReconnect?: () => void;
}

/**
 * Subscribe vào kênh riêng tư /user/queue/notifications (yêu cầu JWT hợp lệ trên CONNECT).
 */
export function useNotificationChannel(
  onNotification: NotificationEventHandler,
  options: UseNotificationChannelOptions = {}
): void {
  const { enabled = true, onReconnect } = options;
  const onNotificationRef = useRef(onNotification);
  const onReconnectRef = useRef(onReconnect);

  useEffect(() => {
    onNotificationRef.current = onNotification;
  }, [onNotification]);

  useEffect(() => {
    onReconnectRef.current = onReconnect;
  }, [onReconnect]);

  useEffect(() => {
    if (!enabled) return;

    const channel = getAuctionChannel();
    const unsub = channel.subscribeNotifications(
      (notification) => onNotificationRef.current(notification),
      () => onReconnectRef.current?.()
    );

    return () => {
      unsub();
    };
  }, [enabled]);
}

export interface UseOrderChatChannelOptions {
  enabled?: boolean;
  onReconnect?: () => void;
}

/**
 * Subscribe vào kênh chat đơn hàng /topic/orders/{orderId}/chat dùng chung client STOMP sẵn có.
 */
export function useOrderChatChannel(
  orderId: number | null | undefined,
  onEvent: OrderChatEventHandler,
  options: UseOrderChatChannelOptions = {}
): void {
  const { enabled = true, onReconnect } = options;
  const onEventRef = useRef(onEvent);
  const onReconnectRef = useRef(onReconnect);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    onReconnectRef.current = onReconnect;
  }, [onReconnect]);

  useEffect(() => {
    if (!enabled || !orderId) return;

    const channel = getAuctionChannel();
    const unsub = channel.subscribeOrderChat(
      orderId,
      (event) => onEventRef.current(event),
      () => onReconnectRef.current?.()
    );

    return () => {
      unsub();
    };
  }, [orderId, enabled]);
}

export interface UseSupportChatChannelOptions {
  enabled?: boolean;
  onReconnect?: () => void;
}

/**
 * Subscribe kênh chat hỗ trợ `/topic/support/users/{userId}` dùng chung STOMP client.
 */
export function useSupportChatChannel(
  userId: number | null | undefined,
  onEvent: SupportChatEventHandler,
  options: UseSupportChatChannelOptions = {}
): void {
  const { enabled = true, onReconnect } = options;
  const onEventRef = useRef(onEvent);
  const onReconnectRef = useRef(onReconnect);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    onReconnectRef.current = onReconnect;
  }, [onReconnect]);

  useEffect(() => {
    if (!enabled || !userId) return;

    const channel = getAuctionChannel();
    const unsub = channel.subscribeSupportChat(
      userId,
      (event) => onEventRef.current(event),
      () => onReconnectRef.current?.()
    );

    return () => {
      unsub();
    };
  }, [userId, enabled]);
}

/**
 * Subscribe kênh inbox hỗ trợ Admin `/topic/admin/support-inbox` dùng chung STOMP client.
 */
export function useAdminSupportInboxChannel(
  onEvent: SupportChatEventHandler,
  options: UseSupportChatChannelOptions = {}
): void {
  const { enabled = true, onReconnect } = options;
  const onEventRef = useRef(onEvent);
  const onReconnectRef = useRef(onReconnect);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    onReconnectRef.current = onReconnect;
  }, [onReconnect]);

  useEffect(() => {
    if (!enabled) return;

    const channel = getAuctionChannel();
    const unsub = channel.subscribeAdminSupportInbox(
      (event) => onEventRef.current(event),
      () => onReconnectRef.current?.()
    );

    return () => {
      unsub();
    };
  }, [enabled]);
}
