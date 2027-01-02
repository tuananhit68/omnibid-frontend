import type {
  ChatConversationItem,
  ChatConversationsResponse,
} from "@/lib/api/contract";
import {
  getClosedChatReasonSuffix,
  isOrderStatusClosedForChat,
} from "@/features/order-chat/utils";
import { UserRole } from "@/types/enums";
import { requireMockAuth } from "../auth";
import { getMockDb } from "../db";
import { mockError } from "../errors";
import { getMockOrderChatMessages } from "./order-chat";

const MAX_CONVERSATIONS = 50;
const DEFAULT_SIZE = 30;
const MAX_PREVIEW_LENGTH = 160;
const ALLOWED_FILTERS = new Set(["all", "open", "unread"]);

function truncatePreview(content: string): string {
  return content.length <= MAX_PREVIEW_LENGTH
    ? content
    : `${content.slice(0, MAX_PREVIEW_LENGTH)}...`;
}

export function handleGetMyChatConversations(
  authHeader: string | undefined,
  params: URLSearchParams
): ChatConversationsResponse {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const rawFilter = (params.get("filter") ?? "all").trim().toLowerCase() || "all";
  if (!ALLOWED_FILTERS.has(rawFilter)) {
    throw mockError("VALIDATION_ERROR", "Tham số filter không hợp lệ", {
      fields: { filter: "Chỉ chấp nhận các giá trị: all, open, unread" },
    });
  }

  const rawSize = Number(params.get("size") ?? String(DEFAULT_SIZE));
  const effectiveSize =
    Number.isFinite(rawSize) && rawSize > 0
      ? Math.min(Math.floor(rawSize), MAX_CONVERSATIONS)
      : DEFAULT_SIZE;

  const db = getMockDb();
  const ownedOrders = db.orders.filter(
    (o) => o.buyerId === user.id || o.sellerId === user.id
  );

  let totalUnreadMessages = 0;
  let totalUnreadConversations = 0;

  interface Candidate {
    item: ChatConversationItem;
    activityMs: number;
  }

  const candidates: Candidate[] = [];

  for (const order of ownedOrders) {
    const isOpen = !isOrderStatusClosedForChat(order.status);
    const messages = [...getMockOrderChatMessages(order.id)].sort(
      (a, b) => a.id - b.id
    );
    const lastMsg = messages[messages.length - 1] ?? null;

    if (!isOpen && !lastMsg) {
      continue;
    }

    const unreadCount = messages.filter(
      (m) => m.senderId !== user.id && !m.readAt
    ).length;
    if (unreadCount > 0) {
      totalUnreadMessages += unreadCount;
      totalUnreadConversations += 1;
    }

    const product = db.products.find((p) => p.id === order.productId);
    const thumbnail =
      product?.images.find((i) => i.isPrimary)?.imageUrl ??
      product?.images[0]?.imageUrl ??
      null;
    const callerIsBuyer = order.buyerId === user.id;
    const counterpartyId = callerIsBuyer ? order.sellerId : order.buyerId;
    const counterparty = db.users.find((u) => u.id === counterpartyId);
    const activityIso = lastMsg?.createdAt ?? order.createdAt;

    candidates.push({
      activityMs: Date.parse(activityIso) || 0,
      item: {
        orderId: order.id,
        orderStatus: order.status,
        isOpen,
        closedReason: isOpen ? null : getClosedChatReasonSuffix(order.status),
        productTitle: product?.title ?? null,
        productThumbnailUrl: thumbnail,
        counterpartyId,
        counterpartyName: counterparty?.fullName ?? null,
        counterpartyAvatarUrl: counterparty?.avatarUrl ?? null,
        counterpartyRole: callerIsBuyer ? "SELLER" : "BUYER",
        lastMessageId: lastMsg?.id ?? null,
        lastMessageContent: lastMsg
          ? lastMsg.content.trim()
            ? truncatePreview(lastMsg.content)
            : lastMsg.attachments.length > 0
              ? "[Hình ảnh]"
              : null
          : null,
        lastMessageSenderId: lastMsg?.senderId ?? null,
        lastMessageAt: lastMsg?.createdAt ?? null,
        unreadCount,
        orderCreatedAt: order.createdAt,
      },
    });
  }

  const filtered = candidates
    .filter(({ item }) => {
      if (rawFilter === "open") return item.isOpen;
      if (rawFilter === "unread") return item.unreadCount > 0;
      return true;
    })
    .sort((a, b) =>
      b.activityMs !== a.activityMs
        ? b.activityMs - a.activityMs
        : b.item.orderId - a.item.orderId
    )
    .slice(0, effectiveSize)
    .map((c) => c.item);

  return {
    totalUnreadMessages,
    totalUnreadConversations,
    conversations: filtered,
  };
}
