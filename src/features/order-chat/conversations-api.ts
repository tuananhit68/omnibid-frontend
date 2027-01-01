import { apiRequest } from "@/lib/api/client";
import type { ChatConversationsResponse } from "@/lib/api/contract";

export type ChatConversationFilter = "all" | "open" | "unread";

export async function getChatConversations(
  filter: ChatConversationFilter = "all",
  size = 30
): Promise<ChatConversationsResponse> {
  return apiRequest<ChatConversationsResponse>({
    method: "GET",
    url: "/me/chat/conversations",
    params: { filter, size },
  });
}
