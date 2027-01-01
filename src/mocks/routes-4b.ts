import { handleGetMyChatConversations } from "./handlers/chat-conversations";
import {
  handleGetOrderChatMessages,
  handleMarkOrderChatRead,
  handleSendOrderChatMessage,
} from "./handlers/order-chat";

function parseJson(data: unknown): Record<string, unknown> {
  if (!data) return {};
  if (typeof data === "string") {
    try {
      return JSON.parse(data) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof data === "object") return data as Record<string, unknown>;
  return {};
}

export function routeMockRequest4b(
  method: string,
  path: string,
  params: URLSearchParams,
  authHeader: string | undefined,
  rawData?: unknown
): { status: number; data: unknown } | null {
  if (method === "GET" && path === "/me/chat/conversations") {
    return {
      status: 200,
      data: handleGetMyChatConversations(authHeader, params),
    };
  }

  const chatMessagesMatch = path.match(/^\/orders\/(\d+)\/chat\/messages$/);
  if (chatMessagesMatch) {
    const orderId = Number(chatMessagesMatch[1]);
    if (method === "GET") {
      return {
        status: 200,
        data: handleGetOrderChatMessages(orderId, authHeader, params),
      };
    }
    if (method === "POST") {
      return {
        status: 201,
        data: handleSendOrderChatMessage(
          orderId,
          authHeader,
          parseJson(rawData)
        ),
      };
    }
  }

  const chatReadMatch = path.match(/^\/orders\/(\d+)\/chat\/read$/);
  if (method === "POST" && chatReadMatch) {
    return {
      status: 200,
      data: handleMarkOrderChatRead(Number(chatReadMatch[1]), authHeader),
    };
  }

  return null;
}
