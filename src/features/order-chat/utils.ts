import type { OrderChatMessage } from "@/lib/api/contract";
import { OrderStatus } from "@/types/enums";
import type { OrderChatMode, OrderChatViewState } from "./types";

export const ORDER_CHAT_MAX_LENGTH = 1000;
export const ORDER_CHAT_GROUP_WINDOW_MS = 5 * 60 * 1000;

export interface GroupedChatMessage {
  message: OrderChatMessage;
  isGroupStart: boolean;
  isGroupEnd: boolean;
  showTimeSeparator: boolean;
}

export function getChatInitials(name?: string | null): string {
  if (!name?.trim()) return "#";
  const parts = name.trim().split(/\s+/);
  const last = parts[parts.length - 1] ?? "";
  return last.charAt(0).toUpperCase() || "#";
}

/**
 * Gom nhóm tin nhắn liên tiếp cùng `senderId` trong cửa sổ <= 5 phút.
 * - `isGroupStart` / `isGroupEnd`: xác định vị trí đầu/giữa/cuối nhóm để co giãn khoảng cách & bo góc.
 * - `showTimeSeparator`: hiện dải phân cách thời gian khi khoảng cách với tin trước > 5 phút.
 */
export function buildGroupedChatMessages(
  messages: OrderChatMessage[],
  windowMs: number = ORDER_CHAT_GROUP_WINDOW_MS
): GroupedChatMessage[] {
  return messages.map((message, index) => {
    const prev = index > 0 ? messages[index - 1] : null;
    const next = index < messages.length - 1 ? messages[index + 1] : null;

    const currentMs = Date.parse(message.createdAt);
    const prevMs = prev ? Date.parse(prev.createdAt) : Number.NaN;
    const nextMs = next ? Date.parse(next.createdAt) : Number.NaN;

    const gapFromPrev =
      Number.isFinite(currentMs) && Number.isFinite(prevMs)
        ? currentMs - prevMs
        : Number.POSITIVE_INFINITY;
    const gapToNext =
      Number.isFinite(currentMs) && Number.isFinite(nextMs)
        ? nextMs - currentMs
        : Number.POSITIVE_INFINITY;

    const sameGroupAsPrev =
      prev !== null &&
      prev.senderId === message.senderId &&
      gapFromPrev >= 0 &&
      gapFromPrev <= windowMs;
    const sameGroupAsNext =
      next !== null &&
      next.senderId === message.senderId &&
      gapToNext >= 0 &&
      gapToNext <= windowMs;

    const showTimeSeparator =
      prev !== null && Number.isFinite(gapFromPrev) && gapFromPrev > windowMs;

    return {
      message,
      isGroupStart: !sameGroupAsPrev,
      isGroupEnd: !sameGroupAsNext,
      showTimeSeparator,
    };
  });
}

export function isOrderStatusClosedForChat(status: OrderStatus): boolean {
  return (
    status === OrderStatus.COMPLETED ||
    status === OrderStatus.CANCELLED ||
    status === OrderStatus.EXPIRED
  );
}

/**
 * Câu 1 dòng hiển thị khi phòng chat đã đóng (đặc biệt khi chưa có tin nhắn).
 */
export function getClosedChatLine(status: OrderStatus): string {
  switch (status) {
    case OrderStatus.COMPLETED:
      return "Phòng chat đã đóng — đơn hàng đã hoàn tất.";
    case OrderStatus.CANCELLED:
      return "Phòng chat đã đóng — đơn hàng đã bị hủy.";
    case OrderStatus.EXPIRED:
      return "Phòng chat đã đóng — đơn hàng quá hạn thanh toán.";
    default:
      return "Phòng chat đã đóng.";
  }
}

export function getClosedChatReasonSuffix(status: OrderStatus): string {
  switch (status) {
    case OrderStatus.COMPLETED:
      return "đơn hàng đã hoàn tất";
    case OrderStatus.CANCELLED:
      return "đơn hàng đã bị hủy";
    case OrderStatus.EXPIRED:
      return "đơn hàng quá hạn thanh toán";
    default:
      return "đơn hàng đã kết thúc";
  }
}

/**
 * Xác định chế độ hiển thị khung chat theo trạng thái mở, số tin nhắn và vai trò xem.
 */
export function resolveOrderChatViewState(
  isOpen: boolean,
  messageCount: number,
  mode: OrderChatMode
): OrderChatViewState {
  if (!isOpen) {
    return messageCount === 0 ? "closed_empty" : "closed_readonly";
  }
  return mode === "admin" ? "open_admin_readonly" : "open_participant";
}

/**
 * Gộp danh sách tin nhắn, khử trùng theo `id` (bản mới hơn ghi đè bản cũ)
 * và sắp xếp tăng dần theo `createdAt` rồi `id`.
 */
export function mergeOrderChatMessages(
  existing: OrderChatMessage[],
  incoming: OrderChatMessage[]
): OrderChatMessage[] {
  const map = new Map<number, OrderChatMessage>();
  for (const msg of existing) {
    map.set(msg.id, msg);
  }
  for (const msg of incoming) {
    const prev = map.get(msg.id);
    map.set(msg.id, prev ? { ...prev, ...msg } : msg);
  }

  return Array.from(map.values()).sort((a, b) => {
    const diff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
    return diff !== 0 ? diff : a.id - b.id;
  });
}

/**
 * Cập nhật `readAt` cho các tin nhắn chưa đọc gửi bởi người khác `readerId`.
 */
export function applyMessagesReadToCache(
  messages: OrderChatMessage[],
  readerId: number | null | undefined,
  readAt: string
): OrderChatMessage[] {
  let changed = false;
  const next = messages.map((msg) => {
    const shouldMark =
      !msg.readAt &&
      (readerId == null || msg.senderId !== readerId);
    if (!shouldMark) return msg;
    changed = true;
    return { ...msg, readAt };
  });
  return changed ? next : messages;
}
