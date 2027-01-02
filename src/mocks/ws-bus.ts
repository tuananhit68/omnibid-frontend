"use client";

import type {
  AuctionEvent,
  Notification,
  OrderChatEvent,
  SupportChatEvent,
} from "@/lib/api/contract";
import { getStoredSession } from "@/lib/auth/session";
import type {
  AuctionChannel,
  AuctionEventHandler,
  NotificationEventHandler,
  OrderChatEventHandler,
  SupportChatEventHandler,
  WsConnectionStatus,
  WsStatusListener,
} from "@/lib/ws/types";

class MockAuctionChannel implements AuctionChannel {
  private subscribers = new Map<number, Set<AuctionEventHandler>>();
  private notificationSubscribers = new Set<NotificationEventHandler>();
  private orderChatSubscribers = new Map<number, Set<OrderChatEventHandler>>();
  private supportChatSubscribers = new Map<number, Set<SupportChatEventHandler>>();
  private adminSupportInboxSubscribers = new Set<SupportChatEventHandler>();
  private statusListeners = new Set<WsStatusListener>();
  private status: WsConnectionStatus = "connected";

  subscribe(auctionId: number, onEvent: AuctionEventHandler): () => void {
    let set = this.subscribers.get(auctionId);
    if (!set) {
      set = new Set();
      this.subscribers.set(auctionId, set);
    }
    set.add(onEvent);
    this.status = "connected";
    this.statusListeners.forEach((fn) => fn(this.status));

    return () => {
      const current = this.subscribers.get(auctionId);
      if (!current) return;
      current.delete(onEvent);
      if (current.size === 0) {
        this.subscribers.delete(auctionId);
      }
    };
  }

  subscribeNotifications(onNotification: NotificationEventHandler): () => void {
    this.notificationSubscribers.add(onNotification);
    this.status = "connected";
    this.statusListeners.forEach((fn) => fn(this.status));

    return () => {
      this.notificationSubscribers.delete(onNotification);
    };
  }

  subscribeOrderChat(
    orderId: number,
    onEvent: OrderChatEventHandler
  ): () => void {
    let set = this.orderChatSubscribers.get(orderId);
    if (!set) {
      set = new Set();
      this.orderChatSubscribers.set(orderId, set);
    }
    set.add(onEvent);
    this.status = "connected";
    this.statusListeners.forEach((fn) => fn(this.status));

    return () => {
      const current = this.orderChatSubscribers.get(orderId);
      if (!current) return;
      current.delete(onEvent);
      if (current.size === 0) {
        this.orderChatSubscribers.delete(orderId);
      }
    };
  }

  subscribeSupportChat(
    userId: number,
    onEvent: SupportChatEventHandler
  ): () => void {
    let set = this.supportChatSubscribers.get(userId);
    if (!set) {
      set = new Set();
      this.supportChatSubscribers.set(userId, set);
    }
    set.add(onEvent);
    this.status = "connected";
    this.statusListeners.forEach((fn) => fn(this.status));

    return () => {
      const current = this.supportChatSubscribers.get(userId);
      if (!current) return;
      current.delete(onEvent);
      if (current.size === 0) {
        this.supportChatSubscribers.delete(userId);
      }
    };
  }

  subscribeAdminSupportInbox(onEvent: SupportChatEventHandler): () => void {
    this.adminSupportInboxSubscribers.add(onEvent);
    this.status = "connected";
    this.statusListeners.forEach((fn) => fn(this.status));

    return () => {
      this.adminSupportInboxSubscribers.delete(onEvent);
    };
  }

  onStatusChange(listener: WsStatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  getStatus(): WsConnectionStatus {
    return this.status;
  }

  reset(): void {
    this.status = "connected";
    this.statusListeners.forEach((fn) => fn(this.status));
  }

  publish(event: AuctionEvent): void {
    const handlers = this.subscribers.get(event.auctionId);
    if (!handlers) return;
    handlers.forEach((fn) => {
      try {
        fn(event);
      } catch {
        // ignore listener error
      }
    });
  }

  publishNotification(userId: number, notification: Notification): void {
    const session = getStoredSession();
    if (!session || session.user.id !== userId) return;
    this.notificationSubscribers.forEach((fn) => {
      try {
        fn(notification);
      } catch {
        // ignore listener error
      }
    });
  }

  publishOrderChat(event: OrderChatEvent): void {
    const handlers = this.orderChatSubscribers.get(event.orderId);
    if (!handlers) return;
    handlers.forEach((fn) => {
      try {
        fn(event);
      } catch {
        // ignore listener error
      }
    });
  }

  publishSupportChat(event: SupportChatEvent): void {
    const handlers = this.supportChatSubscribers.get(event.userId);
    handlers?.forEach((fn) => {
      try {
        fn(event);
      } catch {
        // ignore
      }
    });
    this.adminSupportInboxSubscribers.forEach((fn) => {
      try {
        fn(event);
      } catch {
        // ignore
      }
    });
  }
}

let mockChannelSingleton: MockAuctionChannel | null = null;

export function getMockAuctionChannel(): AuctionChannel {
  if (!mockChannelSingleton) {
    mockChannelSingleton = new MockAuctionChannel();
  }
  return mockChannelSingleton;
}

export function publishAuctionEvent(event: AuctionEvent): void {
  if (!mockChannelSingleton) {
    mockChannelSingleton = new MockAuctionChannel();
  }
  mockChannelSingleton.publish(event);
}

export function publishNotificationEvent(
  userId: number,
  notification: Notification
): void {
  if (!mockChannelSingleton) {
    mockChannelSingleton = new MockAuctionChannel();
  }
  mockChannelSingleton.publishNotification(userId, notification);
}

export function publishOrderChatEvent(event: OrderChatEvent): void {
  if (!mockChannelSingleton) {
    mockChannelSingleton = new MockAuctionChannel();
  }
  mockChannelSingleton.publishOrderChat(event);
}

export function publishSupportChatEvent(event: SupportChatEvent): void {
  if (!mockChannelSingleton) {
    mockChannelSingleton = new MockAuctionChannel();
  }
  mockChannelSingleton.publishSupportChat(event);
}
