import { describe, expect, it } from "vitest";
import type { OrderChatMessage } from "@/lib/api/contract";
import { OrderStatus } from "@/types/enums";
import {
  applyMessagesReadToCache,
  buildGroupedChatMessages,
  getChatInitials,
  getClosedChatLine,
  isOrderStatusClosedForChat,
  mergeOrderChatMessages,
  resolveOrderChatViewState,
} from "./utils";

function makeMsg(overrides: Partial<OrderChatMessage> = {}): OrderChatMessage {
  return {
    id: 1,
    orderId: 10,
    senderId: 3,
    senderName: "Nguyễn Thị Lan Anh",
    senderRole: "BUYER",
    content: "Xin chào",
    attachments: [],
    readAt: null,
    createdAt: "2026-11-10T10:00:00+07:00",
    ...overrides,
  };
}

describe("order-chat closed line & status helpers", () => {
  it("maps exact single-line closed message for COMPLETED, CANCELLED, and EXPIRED", () => {
    expect(getClosedChatLine(OrderStatus.COMPLETED)).toBe(
      "Phòng chat đã đóng — đơn hàng đã hoàn tất."
    );
    expect(getClosedChatLine(OrderStatus.CANCELLED)).toBe(
      "Phòng chat đã đóng — đơn hàng đã bị hủy."
    );
    expect(getClosedChatLine(OrderStatus.EXPIRED)).toBe(
      "Phòng chat đã đóng — đơn hàng quá hạn thanh toán."
    );
  });

  it("identifies closed vs open order statuses accurately", () => {
    expect(isOrderStatusClosedForChat(OrderStatus.PENDING_PAYMENT)).toBe(false);
    expect(isOrderStatusClosedForChat(OrderStatus.PAID)).toBe(false);
    expect(isOrderStatusClosedForChat(OrderStatus.SHIPPING)).toBe(false);
    expect(isOrderStatusClosedForChat(OrderStatus.COMPLETED)).toBe(true);
    expect(isOrderStatusClosedForChat(OrderStatus.CANCELLED)).toBe(true);
    expect(isOrderStatusClosedForChat(OrderStatus.EXPIRED)).toBe(true);
  });

  it("resolves view state for closed-empty, closed-readonly, admin-readonly, and participant-open", () => {
    expect(resolveOrderChatViewState(false, 0, "participant")).toBe(
      "closed_empty"
    );
    expect(resolveOrderChatViewState(false, 0, "admin")).toBe("closed_empty");
    expect(resolveOrderChatViewState(false, 3, "participant")).toBe(
      "closed_readonly"
    );
    expect(resolveOrderChatViewState(false, 3, "admin")).toBe(
      "closed_readonly"
    );
    expect(resolveOrderChatViewState(true, 0, "admin")).toBe(
      "open_admin_readonly"
    );
    expect(resolveOrderChatViewState(true, 2, "participant")).toBe(
      "open_participant"
    );
  });
});

describe("mergeOrderChatMessages & applyMessagesReadToCache", () => {
  it("deduplicates by id, applies newer fields, and sorts ascending by createdAt then id", () => {
    const existing = [
      makeMsg({ id: 2, createdAt: "2026-11-10T10:05:00+07:00", readAt: null }),
    ];
    const incoming = [
      makeMsg({ id: 1, createdAt: "2026-11-10T10:00:00+07:00" }),
      makeMsg({
        id: 2,
        createdAt: "2026-11-10T10:05:00+07:00",
        readAt: "2026-11-10T10:06:00+07:00",
      }),
      makeMsg({ id: 3, createdAt: "2026-11-10T10:07:00+07:00" }),
    ];

    const merged = mergeOrderChatMessages(existing, incoming);
    expect(merged.map((m) => m.id)).toEqual([1, 2, 3]);
    expect(merged[1].readAt).toBe("2026-11-10T10:06:00+07:00");
  });

  it("marks only unread messages sent by the other participant as read", () => {
    const messages = [
      makeMsg({ id: 1, senderId: 2, readAt: null }),
      makeMsg({ id: 2, senderId: 3, readAt: null }),
      makeMsg({
        id: 3,
        senderId: 2,
        readAt: "2026-11-10T10:02:00+07:00",
      }),
    ];

    const updated = applyMessagesReadToCache(
      messages,
      3,
      "2026-11-10T10:10:00+07:00"
    );
    expect(updated[0].readAt).toBe("2026-11-10T10:10:00+07:00");
    expect(updated[1].readAt).toBeNull();
    expect(updated[2].readAt).toBe("2026-11-10T10:02:00+07:00");
  });
});

describe("buildGroupedChatMessages & getChatInitials", () => {
  it("groups consecutive messages from the same sender within 5 minutes and splits beyond 5 minutes", () => {
    const messages = [
      makeMsg({ id: 1, senderId: 3, createdAt: "2026-11-10T10:00:00+07:00" }),
      makeMsg({ id: 2, senderId: 3, createdAt: "2026-11-10T10:02:00+07:00" }),
      makeMsg({ id: 3, senderId: 3, createdAt: "2026-11-10T10:04:30+07:00" }),
      // Cùng người gửi nhưng cách > 5 phút → tách nhóm mới + hiện separator thời gian
      makeMsg({ id: 4, senderId: 3, createdAt: "2026-11-10T10:12:00+07:00" }),
      // Khác người gửi cách 1 phút → nhóm mới, không hiện separator thời gian
      makeMsg({ id: 5, senderId: 2, createdAt: "2026-11-10T10:13:00+07:00" }),
    ];

    const grouped = buildGroupedChatMessages(messages);
    expect(grouped).toHaveLength(5);

    expect(grouped[0]).toMatchObject({
      isGroupStart: true,
      isGroupEnd: false,
      showTimeSeparator: false,
    });
    expect(grouped[1]).toMatchObject({
      isGroupStart: false,
      isGroupEnd: false,
      showTimeSeparator: false,
    });
    expect(grouped[2]).toMatchObject({
      isGroupStart: false,
      isGroupEnd: true,
      showTimeSeparator: false,
    });
    expect(grouped[3]).toMatchObject({
      isGroupStart: true,
      isGroupEnd: true,
      showTimeSeparator: true,
    });
    expect(grouped[4]).toMatchObject({
      isGroupStart: true,
      isGroupEnd: true,
      showTimeSeparator: false,
    });
  });

  it("extracts last-word uppercase initial cleanly", () => {
    expect(getChatInitials("Nguyễn Thị Lan Anh")).toBe("A");
    expect(getChatInitials("minh")).toBe("M");
    expect(getChatInitials("   ")).toBe("#");
    expect(getChatInitials(null)).toBe("#");
  });
});
