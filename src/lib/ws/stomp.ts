"use client";

import { Client, type IMessage, type StompSubscription } from "@stomp/stompjs";
import {
  AuctionEventSchema,
  NotificationSchema,
  OrderChatEventSchema,
  SupportChatEventSchema,
  type AuctionEvent,
  type Notification,
  type OrderChatEvent,
  type SupportChatEvent,
} from "@/lib/api/contract";
import { ensureValidAccessToken } from "@/lib/api/client";
import type {
  AuctionChannel,
  AuctionEventHandler,
  NotificationEventHandler,
  OrderChatEventHandler,
  SupportChatEventHandler,
  WsConnectionStatus,
  WsStatusListener,
} from "./types";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8080/ws";
const USER_NOTIFICATIONS_DESTINATION = "/user/queue/notifications";
const ADMIN_SUPPORT_INBOX_DESTINATION = "/topic/admin/support-inbox";

interface PublicSubEntry {
  destination: string;
  handler: AuctionEventHandler;
  onReconnect?: () => void;
  stompSub?: StompSubscription;
}

interface PrivateSubEntry {
  destination: string;
  onMessage: (body: string) => void;
  onReconnect?: () => void;
  stompSub?: StompSubscription;
}

class StompAuctionChannel implements AuctionChannel {
  private client: Client | null = null;
  private status: WsConnectionStatus = "idle";
  private hasConnectedOnce = false;
  private authenticatedOnConnect = false;
  private statusListeners = new Set<WsStatusListener>();
  private publicEntries = new Set<PublicSubEntry>();
  private privateEntries = new Set<PrivateSubEntry>();

  private hasActiveSubscribers(): boolean {
    return this.publicEntries.size > 0 || this.privateEntries.size > 0;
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

        this.publicEntries.forEach((entry) => {
          this.attachPublic(client, entry);
          if (wasReconnect && entry.onReconnect) entry.onReconnect();
        });

        if (this.authenticatedOnConnect) {
          this.privateEntries.forEach((entry) => {
            this.attachPrivate(client, entry);
            if (wasReconnect && entry.onReconnect) entry.onReconnect();
          });
        }
      },
      onWebSocketClose: () => {
        this.setStatus(
          this.hasActiveSubscribers() ? "reconnecting" : "disconnected"
        );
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

  private attachPublic(client: Client, entry: PublicSubEntry) {
    try {
      entry.stompSub?.unsubscribe();
    } catch {
      // ignore
    }
    if (!client.connected) return;

    entry.stompSub = client.subscribe(entry.destination, (msg: IMessage) => {
      try {
        const parsed = AuctionEventSchema.safeParse(JSON.parse(msg.body));
        if (parsed.success) {
          entry.handler(parsed.data as AuctionEvent);
        } else if (process.env.NODE_ENV === "development") {
          console.warn("[WS] Invalid AuctionEvent payload", parsed.error.issues);
        }
      } catch {
        // ignore non-JSON frame
      }
    });
  }

  private attachPrivate(client: Client, entry: PrivateSubEntry) {
    try {
      entry.stompSub?.unsubscribe();
    } catch {
      // ignore
    }
    if (!client.connected || !this.authenticatedOnConnect) return;

    entry.stompSub = client.subscribe(entry.destination, (msg: IMessage) => {
      entry.onMessage(msg.body);
    });
  }

  private subscribePrivate(
    destination: string,
    onMessage: (body: string) => void,
    onReconnect?: () => void
  ): () => void {
    const entry: PrivateSubEntry = { destination, onMessage, onReconnect };
    this.privateEntries.add(entry);

    const client = this.ensureClient();
    if (client.connected) {
      if (this.authenticatedOnConnect) {
        this.attachPrivate(client, entry);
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
      this.privateEntries.delete(entry);
      if (!this.hasActiveSubscribers() && this.client?.active) {
        void this.client.deactivate();
        this.setStatus("idle");
      }
    };
  }

  subscribe(
    auctionId: number,
    onEvent: AuctionEventHandler,
    onReconnect?: () => void
  ): () => void {
    const entry: PublicSubEntry = {
      destination: `/topic/auctions/${auctionId}`,
      handler: onEvent,
      onReconnect,
    };
    this.publicEntries.add(entry);

    const client = this.ensureClient();
    if (client.connected) {
      this.attachPublic(client, entry);
    } else if (!client.active) {
      client.activate();
    }

    return () => {
      try {
        entry.stompSub?.unsubscribe();
      } catch {
        // ignore
      }
      this.publicEntries.delete(entry);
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
    return this.subscribePrivate(
      USER_NOTIFICATIONS_DESTINATION,
      (body) => {
        try {
          const parsed = NotificationSchema.safeParse(JSON.parse(body));
          if (parsed.success) {
            onNotification(parsed.data as Notification);
          } else if (process.env.NODE_ENV === "development") {
            console.warn("[WS] Invalid Notification payload", parsed.error.issues);
          }
        } catch {
          // ignore
        }
      },
      onReconnect
    );
  }

  subscribeOrderChat(
    orderId: number,
    onEvent: OrderChatEventHandler,
    onReconnect?: () => void
  ): () => void {
    return this.subscribePrivate(
      `/topic/orders/${orderId}/chat`,
      (body) => {
        try {
          const parsed = OrderChatEventSchema.safeParse(JSON.parse(body));
          if (parsed.success) {
            onEvent(parsed.data as OrderChatEvent);
          } else if (process.env.NODE_ENV === "development") {
            console.warn("[WS] Invalid OrderChatEvent payload", parsed.error.issues);
          }
        } catch {
          // ignore
        }
      },
      onReconnect
    );
  }

  subscribeSupportChat(
    userId: number,
    onEvent: SupportChatEventHandler,
    onReconnect?: () => void
  ): () => void {
    return this.subscribePrivate(
      `/topic/support/users/${userId}`,
      (body) => {
        try {
          const parsed = SupportChatEventSchema.safeParse(JSON.parse(body));
          if (parsed.success) {
            onEvent(parsed.data as SupportChatEvent);
          } else if (process.env.NODE_ENV === "development") {
            console.warn("[WS] Invalid SupportChatEvent payload", parsed.error.issues);
          }
        } catch {
          // ignore
        }
      },
      onReconnect
    );
  }

  subscribeAdminSupportInbox(
    onEvent: SupportChatEventHandler,
    onReconnect?: () => void
  ): () => void {
    return this.subscribePrivate(
      ADMIN_SUPPORT_INBOX_DESTINATION,
      (body) => {
        try {
          const parsed = SupportChatEventSchema.safeParse(JSON.parse(body));
          if (parsed.success) {
            onEvent(parsed.data as SupportChatEvent);
          } else if (process.env.NODE_ENV === "development") {
            console.warn("[WS] Invalid AdminSupportInbox payload", parsed.error.issues);
          }
        } catch {
          // ignore
        }
      },
      onReconnect
    );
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
    this.publicEntries.forEach((entry) => {
      try {
        entry.stompSub?.unsubscribe();
      } catch {
        // ignore
      }
      entry.stompSub = undefined;
    });
    this.privateEntries.forEach((entry) => {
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
