"use client";

import { Client, type IMessage, type StompSubscription } from "@stomp/stompjs";
import {
  AuctionEventSchema,
  NotificationSchema,
  OrderChatEventSchema,
  type AuctionEvent,
  type Notification,
  type OrderChatEvent,
} from "@/lib/api/contract";
import { ensureValidAccessToken } from "@/lib/api/client";
import type {
  AuctionChannel,
  AuctionEventHandler,
  NotificationEventHandler,
  OrderChatEventHandler,
  WsConnectionStatus,
  WsStatusListener,
} from "./types";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8080/ws";
const USER_NOTIFICATIONS_DESTINATION = "/user/queue/notifications";

interface SubscriptionEntry {
  auctionId: number;
  handler: AuctionEventHandler;
  onReconnect?: () => void;
  stompSub?: StompSubscription;
}

interface NotificationSubscriptionEntry {
  handler: NotificationEventHandler;
  onReconnect?: () => void;
  stompSub?: StompSubscription;
}

interface OrderChatSubscriptionEntry {
  orderId: number;
  handler: OrderChatEventHandler;
  onReconnect?: () => void;
  stompSub?: StompSubscription;
}

class StompAuctionChannel implements AuctionChannel {
  private client: Client | null = null;
  private status: WsConnectionStatus = "idle";
  private hasConnectedOnce = false;
  private authenticatedOnConnect = false;
  private statusListeners = new Set<WsStatusListener>();
  private entries = new Set<SubscriptionEntry>();
  private notificationEntries = new Set<NotificationSubscriptionEntry>();
  private orderChatEntries = new Set<OrderChatSubscriptionEntry>();

  private hasActiveSubscribers(): boolean {
    return (
      this.entries.size > 0 ||
      this.notificationEntries.size > 0 ||
      this.orderChatEntries.size > 0
    );
  }

  private setStatus(next: WsConnectionStatus) {
    if (this.status === next) return;
    this.status = next;
    this.statusListeners.forEach((fn) => fn(next));
  }

  private ensureClient(): Client {
    if (this.client) return this.client;

    const client = new Client({
      brokerURL: WS_URL,
      reconnectDelay: 4000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      beforeConnect: async () => {
        const token = await ensureValidAccessToken(60_000);
        this.authenticatedOnConnect = Boolean(token);
        client.connectHeaders = token
          ? { Authorization: `Bearer ${token}` }
          : {};
        this.setStatus(this.hasConnectedOnce ? "reconnecting" : "connecting");
      },
      onConnect: () => {
        const wasReconnect = this.hasConnectedOnce;
        this.hasConnectedOnce = true;
        this.setStatus("connected");

        this.entries.forEach((entry) => {
          this.attachStompSubscription(client, entry);
          if (wasReconnect && entry.onReconnect) {
            entry.onReconnect();
          }
        });

        // Chỉ subscribe kênh riêng tư khi CONNECT có JWT hợp lệ
        if (this.authenticatedOnConnect) {
          this.notificationEntries.forEach((entry) => {
            this.attachNotificationSubscription(client, entry);
            if (wasReconnect && entry.onReconnect) {
              entry.onReconnect();
            }
          });
          this.orderChatEntries.forEach((entry) => {
            this.attachOrderChatSubscription(client, entry);
            if (wasReconnect && entry.onReconnect) {
              entry.onReconnect();
            }
          });
        }
      },
      onWebSocketClose: () => {
        if (this.hasActiveSubscribers()) {
          this.setStatus("reconnecting");
        } else {
          this.setStatus("disconnected");
        }
      },
      onStompError: () => {
        if (this.hasActiveSubscribers()) {
          this.setStatus("reconnecting");
        }
      },
    });

    this.client = client;
    return client;
  }

  private attachStompSubscription(client: Client, entry: SubscriptionEntry) {
    try {
      entry.stompSub?.unsubscribe();
    } catch {
      // Bỏ qua lỗi khi đóng subscription cũ
    }
    if (!client.connected) return;

    const destination = `/topic/auctions/${entry.auctionId}`;
    entry.stompSub = client.subscribe(destination, (message: IMessage) => {
      try {
        const raw = JSON.parse(message.body) as unknown;
        const parsed = AuctionEventSchema.safeParse(raw);
        if (parsed.success) {
          entry.handler(parsed.data as AuctionEvent);
        } else if (process.env.NODE_ENV === "development") {
          console.warn("[WS] Invalid AuctionEvent payload", parsed.error.issues);
        }
      } catch {
        // Bỏ qua frame không phải JSON
      }
    });
  }

  private attachNotificationSubscription(
    client: Client,
    entry: NotificationSubscriptionEntry
  ) {
    try {
      entry.stompSub?.unsubscribe();
    } catch {
      // Bỏ qua lỗi khi đóng subscription cũ
    }
    if (!client.connected || !this.authenticatedOnConnect) return;

    entry.stompSub = client.subscribe(
      USER_NOTIFICATIONS_DESTINATION,
      (message: IMessage) => {
        try {
          const raw = JSON.parse(message.body) as unknown;
          const parsed = NotificationSchema.safeParse(raw);
          if (parsed.success) {
            entry.handler(parsed.data as Notification);
          } else if (process.env.NODE_ENV === "development") {
            console.warn("[WS] Invalid Notification payload", parsed.error.issues);
          }
        } catch {
          // Bỏ qua frame không phải JSON
        }
      }
    );
  }

  private attachOrderChatSubscription(
    client: Client,
    entry: OrderChatSubscriptionEntry
  ) {
    try {
      entry.stompSub?.unsubscribe();
    } catch {
      // ignore
    }
    if (!client.connected || !this.authenticatedOnConnect) return;

    const destination = `/topic/orders/${entry.orderId}/chat`;
    entry.stompSub = client.subscribe(destination, (message: IMessage) => {
      try {
        const raw = JSON.parse(message.body) as unknown;
        const parsed = OrderChatEventSchema.safeParse(raw);
        if (parsed.success) {
          entry.handler(parsed.data as OrderChatEvent);
        } else if (process.env.NODE_ENV === "development") {
          console.warn("[WS] Invalid OrderChatEvent payload", parsed.error.issues);
        }
      } catch {
        // Bỏ qua frame không phải JSON
      }
    });
  }

  subscribe(
    auctionId: number,
    onEvent: AuctionEventHandler,
    onReconnect?: () => void
  ): () => void {
    const entry: SubscriptionEntry = {
      auctionId,
      handler: onEvent,
      onReconnect,
    };
    this.entries.add(entry);

    const client = this.ensureClient();
    if (client.connected) {
      this.attachStompSubscription(client, entry);
    } else if (!client.active) {
      client.activate();
    }

    return () => {
      try {
        entry.stompSub?.unsubscribe();
      } catch {
        // ignore
      }
      this.entries.delete(entry);
      if (!this.hasActiveSubscribers() && this.client?.active) {
        void this.client.deactivate();
        this.setStatus("idle");
      }
    };
  }

  subscribeNotifications(
    onNotification: NotificationEventHandler,
    onReconnect?: () => void
  ): () => void {
    const entry: NotificationSubscriptionEntry = {
      handler: onNotification,
      onReconnect,
    };
    this.notificationEntries.add(entry);

    const client = this.ensureClient();
    if (client.connected) {
      if (this.authenticatedOnConnect) {
        this.attachNotificationSubscription(client, entry);
      } else {
        // Kết nối hiện tại là ẩn danh (guest vừa đăng nhập) → reset để CONNECT lại kèm JWT
        this.reset();
      }
    } else if (!client.active) {
      client.activate();
    }

    return () => {
      try {
        entry.stompSub?.unsubscribe();
      } catch {
        // ignore
      }
      this.notificationEntries.delete(entry);
      if (!this.hasActiveSubscribers() && this.client?.active) {
        void this.client.deactivate();
        this.setStatus("idle");
      }
    };
  }

  subscribeOrderChat(
    orderId: number,
    onEvent: OrderChatEventHandler,
    onReconnect?: () => void
  ): () => void {
    const entry: OrderChatSubscriptionEntry = {
      orderId,
      handler: onEvent,
      onReconnect,
    };
    this.orderChatEntries.add(entry);

    const client = this.ensureClient();
    if (client.connected) {
      if (this.authenticatedOnConnect) {
        this.attachOrderChatSubscription(client, entry);
      } else {
        this.reset();
      }
    } else if (!client.active) {
      client.activate();
    }

    return () => {
      try {
        entry.stompSub?.unsubscribe();
      } catch {
        // ignore
      }
      this.orderChatEntries.delete(entry);
      if (!this.hasActiveSubscribers() && this.client?.active) {
        void this.client.deactivate();
        this.setStatus("idle");
      }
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
    this.entries.forEach((entry) => {
      try {
        entry.stompSub?.unsubscribe();
      } catch {
        // ignore
      }
      entry.stompSub = undefined;
    });

    this.notificationEntries.forEach((entry) => {
      try {
        entry.stompSub?.unsubscribe();
      } catch {
        // ignore
      }
      entry.stompSub = undefined;
    });

    this.orderChatEntries.forEach((entry) => {
      try {
        entry.stompSub?.unsubscribe();
      } catch {
        // ignore
      }
      entry.stompSub = undefined;
    });

    if (this.client) {
      const oldClient = this.client;
      this.client = null;
      void oldClient.deactivate();
    }
    this.hasConnectedOnce = false;
    this.authenticatedOnConnect = false;
    this.setStatus("idle");

    if (this.hasActiveSubscribers()) {
      const nextClient = this.ensureClient();
      nextClient.activate();
    }
  }
}

let stompSingleton: StompAuctionChannel | null = null;

export function getStompAuctionChannel(): AuctionChannel {
  if (!stompSingleton) {
    stompSingleton = new StompAuctionChannel();
  }
  return stompSingleton;
}
