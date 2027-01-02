/**
 * OmniBid v4 — Hợp đồng DTO cho Chat hỗ trợ trực tiếp Admin ↔ User (V15 + V16).
 */
import { z } from "zod";
import { UserRole, UserStatus } from "@/types/enums";
import { ChatAttachmentSchema } from "./contract-order-chat";

const UserRoleSchemaSupport = z.enum([UserRole.USER, UserRole.ADMIN]);
const UserStatusSchemaSupport = z.enum([UserStatus.ACTIVE, UserStatus.BANNED]);

export const SupportChatSenderRoleSchema = z.enum(["USER", "ADMIN"]);
export type SupportChatSenderRole = z.infer<typeof SupportChatSenderRoleSchema>;

export const SupportChatEventTypeSchema = z.enum([
  "MESSAGE_SENT",
  "MESSAGES_READ",
]);
export type SupportChatEventType = z.infer<typeof SupportChatEventTypeSchema>;

export const SupportChatMessageSchema = z.object({
  id: z.number(),
  conversationId: z.number(),
  senderId: z.number(),
  senderName: z.string().nullish(),
  senderAvatarUrl: z.string().nullish(),
  senderRole: SupportChatSenderRoleSchema,
  content: z.string(),
  attachments: z
    .array(ChatAttachmentSchema)
    .nullish()
    .transform((v) => v ?? []),
  createdAt: z.string(),
  readAt: z.string().nullish(),
});
export type SupportChatMessage = z.infer<typeof SupportChatMessageSchema>;

export const SupportChatThreadSchema = z.object({
  userId: z.number(),
  userName: z.string().nullish(),
  userAvatarUrl: z.string().nullish(),
  userStatus: UserStatusSchemaSupport.nullish(),
  conversationId: z.number().nullish(),
  totalCount: z.number(),
  unreadCount: z.number(),
  hasMore: z.boolean(),
  nextBeforeId: z.number().nullish(),
  messages: z.array(SupportChatMessageSchema),
});
export type SupportChatThread = z.infer<typeof SupportChatThreadSchema>;

export const MarkSupportChatReadResponseSchema = z.object({
  updatedCount: z.number(),
  readAt: z.string(),
});
export type MarkSupportChatReadResponse = z.infer<
  typeof MarkSupportChatReadResponseSchema
>;

export const SupportChatEventSchema = z.object({
  type: SupportChatEventTypeSchema,
  userId: z.number(),
  conversationId: z.number().nullish(),
  message: SupportChatMessageSchema.nullish(),
  readerRole: SupportChatSenderRoleSchema.nullish(),
  readerId: z.number().nullish(),
  readAt: z.string().nullish(),
  updatedCount: z.number().nullish(),
});
export type SupportChatEvent = z.infer<typeof SupportChatEventSchema>;

export const AdminSupportConversationItemSchema = z.object({
  conversationId: z.number(),
  userId: z.number(),
  userName: z.string().nullish(),
  userAvatarUrl: z.string().nullish(),
  userEmail: z.string().nullish(),
  userStatus: UserStatusSchemaSupport.nullish(),
  lastMessageId: z.number().nullish(),
  lastMessageContent: z.string().nullish(),
  lastMessageSenderRole: SupportChatSenderRoleSchema.nullish(),
  lastMessageAt: z.string().nullish(),
  unreadCount: z.number(),
  createdAt: z.string(),
});
export type AdminSupportConversationItem = z.infer<
  typeof AdminSupportConversationItemSchema
>;

export const AdminSupportConversationsResponseSchema = z.object({
  totalUnreadMessages: z.number(),
  totalUnreadConversations: z.number(),
  conversations: z.array(AdminSupportConversationItemSchema),
});
export type AdminSupportConversationsResponse = z.infer<
  typeof AdminSupportConversationsResponseSchema
>;

export const AdminSupportUserSearchItemSchema = z.object({
  userId: z.number(),
  fullName: z.string().nullish(),
  avatarUrl: z.string().nullish(),
  email: z.string().nullish(),
  role: UserRoleSchemaSupport,
  status: UserStatusSchemaSupport,
  conversationId: z.number().nullish(),
  unreadCount: z.number(),
  lastMessageAt: z.string().nullish(),
});
export type AdminSupportUserSearchItem = z.infer<
  typeof AdminSupportUserSearchItemSchema
>;

export interface EndpointSchemaRuleSupportChat {
  method: string;
  pattern: RegExp;
  schema: z.ZodTypeAny;
}

export const ENDPOINT_SCHEMA_RULES_SUPPORT_CHAT: EndpointSchemaRuleSupportChat[] =
  [
    {
      method: "GET",
      pattern: /^\/support-chat\/me$/,
      schema: SupportChatThreadSchema,
    },
    {
      method: "POST",
      pattern: /^\/support-chat\/me\/messages$/,
      schema: SupportChatMessageSchema,
    },
    {
      method: "POST",
      pattern: /^\/support-chat\/me\/read$/,
      schema: MarkSupportChatReadResponseSchema,
    },
    {
      method: "GET",
      pattern: /^\/admin\/support-chat\/conversations$/,
      schema: AdminSupportConversationsResponseSchema,
    },
    {
      method: "GET",
      pattern: /^\/admin\/support-chat\/users$/,
      schema: z.array(AdminSupportUserSearchItemSchema),
    },
    {
      method: "GET",
      pattern: /^\/admin\/support-chat\/users\/\d+\/messages$/,
      schema: SupportChatThreadSchema,
    },
    {
      method: "POST",
      pattern: /^\/admin\/support-chat\/users\/\d+\/messages$/,
      schema: SupportChatMessageSchema,
    },
    {
      method: "POST",
      pattern: /^\/admin\/support-chat\/users\/\d+\/read$/,
      schema: MarkSupportChatReadResponseSchema,
    },
  ];
