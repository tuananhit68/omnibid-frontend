import { apiRequest } from "@/lib/api/client";
import type {
  AdminSupportConversationsResponse,
  AdminSupportUserSearchItem,
  MarkSupportChatReadResponse,
  SupportChatMessage,
  SupportChatThread,
} from "@/lib/api/contract";

export type AdminSupportFilter = "all" | "unread";

export function getMySupportThread(params?: {
  beforeId?: number;
  size?: number;
}): Promise<SupportChatThread> {
  return apiRequest<SupportChatThread>({
    url: "/support-chat/me",
    method: "GET",
    params: {
      beforeId: params?.beforeId,
      size: params?.size ?? 50,
    },
  });
}

export function sendMySupportMessage(
  content: string,
  attachmentIds?: number[]
): Promise<SupportChatMessage> {
  return apiRequest<SupportChatMessage>({
    url: "/support-chat/me/messages",
    method: "POST",
    data:
      attachmentIds && attachmentIds.length > 0
        ? { content, attachmentIds }
        : { content },
  });
}

export function markMySupportRead(): Promise<MarkSupportChatReadResponse> {
  return apiRequest<MarkSupportChatReadResponse>({
    url: "/support-chat/me/read",
    method: "POST",
  });
}

export function getAdminSupportConversations(params?: {
  filter?: AdminSupportFilter;
  keyword?: string;
  size?: number;
}): Promise<AdminSupportConversationsResponse> {
  return apiRequest<AdminSupportConversationsResponse>({
    url: "/admin/support-chat/conversations",
    method: "GET",
    params: {
      filter: params?.filter ?? "all",
      keyword: params?.keyword?.trim() || undefined,
      size: params?.size ?? 30,
    },
  });
}

export function searchAdminSupportUsers(
  keyword: string,
  size = 15
): Promise<AdminSupportUserSearchItem[]> {
  return apiRequest<AdminSupportUserSearchItem[]>({
    url: "/admin/support-chat/users",
    method: "GET",
    params: {
      keyword: keyword.trim() || undefined,
      size,
    },
  });
}

export function getAdminSupportUserThread(
  userId: number,
  params?: { beforeId?: number; size?: number }
): Promise<SupportChatThread> {
  return apiRequest<SupportChatThread>({
    url: `/admin/support-chat/users/${userId}/messages`,
    method: "GET",
    params: {
      beforeId: params?.beforeId,
      size: params?.size ?? 50,
    },
  });
}

export function sendAdminSupportMessage(
  userId: number,
  content: string,
  attachmentIds?: number[]
): Promise<SupportChatMessage> {
  return apiRequest<SupportChatMessage>({
    url: `/admin/support-chat/users/${userId}/messages`,
    method: "POST",
    data:
      attachmentIds && attachmentIds.length > 0
        ? { content, attachmentIds }
        : { content },
  });
}

export function markAdminSupportRead(
  userId: number
): Promise<MarkSupportChatReadResponse> {
  return apiRequest<MarkSupportChatReadResponse>({
    url: `/admin/support-chat/users/${userId}/read`,
    method: "POST",
  });
}
