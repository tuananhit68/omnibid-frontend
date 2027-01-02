/**
 * OmniBid v4 — Hợp đồng DTO cho Đợt 4b & V16: Chat 1-1 theo đơn hàng + ảnh đính kèm.
 */
import { z } from "zod";
import { OrderStatus } from "@/types/enums";

const OrderStatusValueSchema = z.enum([
  OrderStatus.PENDING_PAYMENT,
  OrderStatus.PAID,
  OrderStatus.SHIPPING,
  OrderStatus.COMPLETED,
  OrderStatus.CANCELLED,
  OrderStatus.EXPIRED,
]);

export const ChatAttachmentScopeSchema = z.enum(["ORDER", "SUPPORT"]);
export type ChatAttachmentScope = z.infer<typeof ChatAttachmentScopeSchema>;

export const ChatAttachmentSchema = z.object({
  id: z.number(),
  scope: ChatAttachmentScopeSchema,
  targetId: z.number(),
  url: z.string(),
  originalFilename: z.string(),
  contentType: z.string(),
  fileSizeBytes: z.number(),
  width: z.number().nullish(),
  height: z.number().nullish(),
  createdAt: z.string(),
});
export type ChatAttachment = z.infer<typeof ChatAttachmentSchema>;

export const OrderChatParticipantRoleSchema = z.enum(["BUYER", "SELLER"]);
export type OrderChatParticipantRole = z.infer<
  typeof OrderChatParticipantRoleSchema
>;

export const OrderChatMessageSchema = z.object({
  id: z.number(),
  orderId: z.number(),
  senderId: z.number(),
  senderName: z.string().nullable(),
  senderAvatarUrl: z.string().nullish(),
  senderRole: OrderChatParticipantRoleSchema,
  content: z.string(),
  attachments: z
    .array(ChatAttachmentSchema)
    .nullish()
    .transform((v) => v ?? []),
  createdAt: z.string(),
  readAt: z.string().nullish(),
});
export type OrderChatMessage = z.infer<typeof OrderChatMessageSchema>;

export const OrderChatResponseSchema = z.object({
  orderId: z.number(),
  orderStatus: OrderStatusValueSchema,
  isOpen: z.boolean(),
  closedReason: z.string().nullish(),
  totalCount: z.number(),
  unreadCount: z.number(),
  hasMore: z.boolean(),
  nextBeforeId: z.number().nullish(),
  buyerId: z.number(),
  buyerName: z.string().nullable(),
  buyerAvatarUrl: z.string().nullish(),
  sellerId: z.number(),
  sellerName: z.string().nullable(),
  sellerAvatarUrl: z.string().nullish(),
  messages: z.array(OrderChatMessageSchema),
});
export type OrderChatResponse = z.infer<typeof OrderChatResponseSchema>;

export const ReadOrderChatResponseSchema = z.object({
  updatedCount: z.number(),
  readAt: z.string().nullish(),
});
export type ReadOrderChatResponse = z.infer<typeof ReadOrderChatResponseSchema>;

export const OrderChatEventTypeSchema = z.enum([
  "MESSAGE_SENT",
  "MESSAGES_READ",
  "CHAT_CLOSED",
]);
export type OrderChatEventType = z.infer<typeof OrderChatEventTypeSchema>;

export const OrderChatEventSchema = z.object({
  type: OrderChatEventTypeSchema,
  orderId: z.number(),
  orderStatus: OrderStatusValueSchema.nullish(),
  closedReason: z.string().nullish(),
  message: OrderChatMessageSchema.nullish(),
  readerId: z.number().nullish(),
  readAt: z.string().nullish(),
  updatedCount: z.number().nullish(),
});
export type OrderChatEvent = z.infer<typeof OrderChatEventSchema>;

export const ChatConversationItemSchema = z.object({
  orderId: z.number(),
  orderStatus: OrderStatusValueSchema,
  isOpen: z.boolean(),
  closedReason: z.string().nullish(),
  productTitle: z.string().nullish(),
  productThumbnailUrl: z.string().nullish(),
  counterpartyId: z.number(),
  counterpartyName: z.string().nullish(),
  counterpartyAvatarUrl: z.string().nullish(),
  counterpartyRole: OrderChatParticipantRoleSchema,
  lastMessageId: z.number().nullish(),
  lastMessageContent: z.string().nullish(),
  lastMessageSenderId: z.number().nullish(),
  lastMessageAt: z.string().nullish(),
  unreadCount: z.number(),
  orderCreatedAt: z.string(),
});
export type ChatConversationItem = z.infer<typeof ChatConversationItemSchema>;

export const ChatConversationsResponseSchema = z.object({
  totalUnreadMessages: z.number(),
  totalUnreadConversations: z.number(),
  conversations: z.array(ChatConversationItemSchema),
});
export type ChatConversationsResponse = z.infer<
  typeof ChatConversationsResponseSchema
>;

export interface EndpointSchemaRule4b {
  method: string;
  pattern: RegExp;
  schema: z.ZodTypeAny;
}

export const ENDPOINT_SCHEMA_RULES_ORDER_CHAT: EndpointSchemaRule4b[] = [
  {
    method: "POST",
    pattern: /^\/chat\/attachments$/,
    schema: ChatAttachmentSchema,
  },
  {
    method: "GET",
    pattern: /^\/me\/chat\/conversations$/,
    schema: ChatConversationsResponseSchema,
  },
  {
    method: "GET",
    pattern: /^\/orders\/\d+\/chat\/messages$/,
    schema: OrderChatResponseSchema,
  },
  {
    method: "POST",
    pattern: /^\/orders\/\d+\/chat\/messages$/,
    schema: OrderChatMessageSchema,
  },
  {
    method: "POST",
    pattern: /^\/orders\/\d+\/chat\/read$/,
    schema: ReadOrderChatResponseSchema,
  },
];
