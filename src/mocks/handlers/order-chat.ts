import type {
  OrderChatMessage,
  OrderChatResponse,
  ReadOrderChatResponse,
} from "@/lib/api/contract";
import {
  getClosedChatReasonSuffix,
  isOrderStatusClosedForChat,
  ORDER_CHAT_MAX_LENGTH,
} from "@/features/order-chat/utils";
import { UserRole } from "@/types/enums";
import { requireMockAuth } from "../auth";
import { getMockDb, mockNowIso } from "../db";
import { mockError } from "../errors";
import { publishOrderChatEvent } from "../ws-bus";

let nextMessageId = 1000;

const MOCK_CHAT_MESSAGES = new Map<number, OrderChatMessage[]>([
  [
    1,
    [
      {
        id: 901,
        orderId: 1,
        senderId: 3,
        senderName: "Nguyễn Thị Lan Anh",
        senderRole: "BUYER",
        content:
          "Chào shop, mình vừa cập nhật địa chỉ giao hàng. Nhờ shop kiểm tra giúp nhé!",
        readAt: new Date(Date.now() - 25 * 60_000).toISOString(),
        createdAt: new Date(Date.now() - 30 * 60_000).toISOString(),
      },
      {
        id: 902,
        orderId: 1,
        senderId: 2,
        senderName: "Trần Minh Quân",
        senderRole: "SELLER",
        content:
          "Chào bạn, mình đã nhận được thông tin. Sau khi hoàn tất thanh toán mình sẽ đóng gói gửi ngay trong ngày.",
        readAt: null,
        createdAt: new Date(Date.now() - 20 * 60_000).toISOString(),
      },
    ],
  ],
  [
    2,
    [
      {
        id: 903,
        orderId: 2,
        senderId: 2,
        senderName: "Trần Minh Quân",
        senderRole: "SELLER",
        content: "Mình đã nhận thanh toán, chiều nay sẽ bàn giao đơn vị vận chuyển.",
        readAt: null,
        createdAt: new Date(Date.now() - 45 * 60_000).toISOString(),
      },
    ],
  ],
  [
    3,
    [
      {
        id: 904,
        orderId: 3,
        senderId: 2,
        senderName: "Trần Minh Quân",
        senderRole: "SELLER",
        content: "Hàng đang trên đường giao, bạn chú ý điện thoại giúp shop nhé.",
        readAt: null,
        createdAt: new Date(Date.now() - 60 * 60_000).toISOString(),
      },
    ],
  ],
]);

export function getMockOrderChatMessages(orderId: number): OrderChatMessage[] {
  return MOCK_CHAT_MESSAGES.get(orderId) ?? [];
}

export function handleGetOrderChatMessages(
  orderId: number,
  authHeader: string | undefined,
  params: URLSearchParams
): OrderChatResponse {
  const user = requireMockAuth(authHeader, [UserRole.USER, UserRole.ADMIN]);
  const db = getMockDb();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw mockError("NOT_FOUND", "Không tìm thấy đơn hàng");

  const isParticipant = order.buyerId === user.id || order.sellerId === user.id;
  if (user.role !== UserRole.ADMIN && !isParticipant) {
    throw mockError("FORBIDDEN");
  }

  const size = Math.min(Math.max(Number(params.get("size") ?? "50") || 50, 1), 100);
  const beforeIdParam = params.get("beforeId");
  const beforeId =
    beforeIdParam && !Number.isNaN(Number(beforeIdParam))
      ? Number(beforeIdParam)
      : null;

  const all = [...(MOCK_CHAT_MESSAGES.get(orderId) ?? [])].sort((a, b) =>
    a.id - b.id
  );
  const filtered =
    beforeId !== null ? all.filter((m) => m.id < beforeId) : all;

  const startIdx = Math.max(0, filtered.length - size);
  const slice = filtered.slice(startIdx);
  const hasMore = startIdx > 0;
  const isOpen = !isOrderStatusClosedForChat(order.status);

  const buyer = db.users.find((u) => u.id === order.buyerId);
  const seller = db.users.find((u) => u.id === order.sellerId);

  const unreadCount =
    user.role === UserRole.ADMIN
      ? 0
      : all.filter((m) => m.senderId !== user.id && !m.readAt).length;

  return {
    orderId,
    orderStatus: order.status,
    isOpen,
    closedReason: isOpen ? null : getClosedChatReasonSuffix(order.status),
    totalCount: all.length,
    unreadCount,
    hasMore,
    nextBeforeId: hasMore && slice.length > 0 ? slice[0].id : null,
    buyerId: order.buyerId,
    buyerName: buyer?.fullName ?? "",
    sellerId: order.sellerId,
    sellerName: seller?.fullName ?? "",
    messages: slice,
  };
}

export function handleSendOrderChatMessage(
  orderId: number,
  authHeader: string | undefined,
  body: Record<string, unknown>
): OrderChatMessage {
  const user = requireMockAuth(authHeader, [UserRole.USER, UserRole.ADMIN]);
  if (user.role === UserRole.ADMIN) {
    throw mockError("ORDER_CHAT_ADMIN_READ_ONLY");
  }

  const db = getMockDb();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw mockError("NOT_FOUND", "Không tìm thấy đơn hàng");

  const isBuyer = order.buyerId === user.id;
  const isSeller = order.sellerId === user.id;
  if (!isBuyer && !isSeller) {
    throw mockError("FORBIDDEN");
  }

  if (isOrderStatusClosedForChat(order.status)) {
    throw mockError("ORDER_CHAT_CLOSED");
  }

  const content =
    typeof body.content === "string" ? body.content.trim() : "";
  if (!content || content.length > ORDER_CHAT_MAX_LENGTH) {
    throw mockError(
      "VALIDATION_ERROR",
      `Nội dung tin nhắn phải từ 1 đến ${ORDER_CHAT_MAX_LENGTH} ký tự`
    );
  }

  const created: OrderChatMessage = {
    id: nextMessageId++,
    orderId,
    senderId: user.id,
    senderName: user.fullName,
    senderRole: isBuyer ? "BUYER" : "SELLER",
    content,
    readAt: null,
    createdAt: mockNowIso(),
  };

  const list = MOCK_CHAT_MESSAGES.get(orderId) ?? [];
  list.push(created);
  MOCK_CHAT_MESSAGES.set(orderId, list);

  publishOrderChatEvent({
    type: "MESSAGE_SENT",
    orderId,
    orderStatus: order.status,
    message: created,
  });

  return created;
}

export function handleMarkOrderChatRead(
  orderId: number,
  authHeader: string | undefined
): ReadOrderChatResponse {
  const user = requireMockAuth(authHeader, [UserRole.USER, UserRole.ADMIN]);
  if (user.role === UserRole.ADMIN) {
    throw mockError("ORDER_CHAT_ADMIN_READ_ONLY");
  }

  const db = getMockDb();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw mockError("NOT_FOUND", "Không tìm thấy đơn hàng");

  if (order.buyerId !== user.id && order.sellerId !== user.id) {
    throw mockError("FORBIDDEN");
  }

  const list = MOCK_CHAT_MESSAGES.get(orderId) ?? [];
  const nowIso = mockNowIso();
  let updatedCount = 0;

  for (const msg of list) {
    if (msg.senderId !== user.id && !msg.readAt) {
      msg.readAt = nowIso;
      updatedCount += 1;
    }
  }

  if (updatedCount > 0) {
    publishOrderChatEvent({
      type: "MESSAGES_READ",
      orderId,
      orderStatus: order.status,
      readerId: user.id,
      readAt: nowIso,
      updatedCount,
    });
  }

  return {
    updatedCount,
    readAt: nowIso,
  };
}
