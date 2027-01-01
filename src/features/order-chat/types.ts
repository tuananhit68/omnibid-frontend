import type {
  OrderChatEvent,
  OrderChatMessage,
  OrderChatParticipantRole,
  OrderChatResponse,
  ReadOrderChatResponse,
} from "@/lib/api/contract";
import type { OrderStatus } from "@/types/enums";

export type {
  OrderChatEvent,
  OrderChatMessage,
  OrderChatParticipantRole,
  OrderChatResponse,
  ReadOrderChatResponse,
};

export type OrderChatMode = "participant" | "admin";

export type OrderChatViewState =
  | "closed_empty"
  | "closed_readonly"
  | "open_admin_readonly"
  | "open_participant";

export interface OrderChatPanelProps {
  orderId: number;
  orderStatus: OrderStatus;
  mode: OrderChatMode;
  buyerName: string;
  sellerName: string;
  viewerRole?: "BUYER" | "SELLER";
}
