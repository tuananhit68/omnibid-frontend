import type {
  AuctionEvent,
  Notification,
  OrderChatEvent,
  SupportChatEvent,
} from "@/lib/api/contract";

export type { AuctionEvent, Notification, OrderChatEvent, SupportChatEvent };

export type WsConnectionStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected";

export type AuctionEventHandler = (event: AuctionEvent) => void;
export type NotificationEventHandler = (notification: Notification) => void;
export type OrderChatEventHandler = (event: OrderChatEvent) => void;
export type SupportChatEventHandler = (event: SupportChatEvent) => void;
export type WsStatusListener = (status: WsConnectionStatus) => void;

export interface AuctionChannel {
  subscribe(
    auctionId: number,
    onEvent: AuctionEventHandler,
    onReconnect?: () => void
  ): () => void;
  subscribeNotifications(
    onNotification: NotificationEventHandler,
    onReconnect?: () => void
  ): () => void;
  subscribeOrderChat(
    orderId: number,
    onEvent: OrderChatEventHandler,
    onReconnect?: () => void
  ): () => void;
  subscribeSupportChat(
    userId: number,
    onEvent: SupportChatEventHandler,
    onReconnect?: () => void
  ): () => void;
  subscribeAdminSupportInbox(
    onEvent: SupportChatEventHandler,
    onReconnect?: () => void
  ): () => void;
  onStatusChange(listener: WsStatusListener): () => void;
  getStatus(): WsConnectionStatus;
  reset(): void;
}
