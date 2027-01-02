import { apiRequest } from "@/lib/api/client";
import type {
  OrderChatMessage,
  OrderChatResponse,
  ReadOrderChatResponse,
} from "@/lib/api/contract";

export async function getOrderChatMessages(
  orderId: number,
  params?: { beforeId?: number; size?: number }
): Promise<OrderChatResponse> {
  const query: Record<string, number> = {
    size: params?.size ?? 50,
  };
  if (params?.beforeId !== undefined) {
    query.beforeId = params.beforeId;
  }
  return apiRequest<OrderChatResponse>({
    method: "GET",
    url: `/orders/${orderId}/chat/messages`,
    params: query,
  });
}

export async function sendOrderChatMessage(
  orderId: number,
  content: string,
  attachmentIds?: number[]
): Promise<OrderChatMessage> {
  return apiRequest<OrderChatMessage>({
    method: "POST",
    url: `/orders/${orderId}/chat/messages`,
    data:
      attachmentIds && attachmentIds.length > 0
        ? { content, attachmentIds }
        : { content },
  });
}

export async function markOrderChatRead(
  orderId: number
): Promise<ReadOrderChatResponse> {
  return apiRequest<ReadOrderChatResponse>({
    method: "POST",
    url: `/orders/${orderId}/chat/read`,
  });
}
