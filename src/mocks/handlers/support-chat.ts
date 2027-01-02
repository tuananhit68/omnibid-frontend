import type {
  AdminSupportConversationItem,
  AdminSupportConversationsResponse,
  AdminSupportUserSearchItem,
  MarkSupportChatReadResponse,
  SupportChatMessage,
  SupportChatThread,
} from "@/lib/api/contract";
import { UserRole } from "@/types/enums";
import { requireMockAuth } from "../auth";
import { getMockDb, mockNowIso } from "../db";
import { mockError } from "../errors";
import { publishSupportChatEvent } from "../ws-bus";
import { consumeMockChatAttachments } from "./chat-attachments";

interface MockSupportConversation {
  conversationId: number;
  userId: number;
  createdAt: string;
  messages: SupportChatMessage[];
}

let nextSupportConvId = 100;
let nextSupportMsgId = 5000;

const SUPPORT_BY_USER_ID = new Map<number, MockSupportConversation>([
  [
    3,
    {
      conversationId: 101,
      userId: 3,
      createdAt: "2026-11-20T09:00:00+07:00",
      messages: [
        {
          id: 5001,
          conversationId: 101,
          senderId: 3,
          senderName: "Nguyễn Thị Lan Anh",
          senderAvatarUrl: null,
          senderRole: "USER",
          content: "Chào quản trị viên, mình cần hỗ trợ kiểm tra đơn hàng #4 ạ.",
          attachments: [],
          createdAt: "2026-11-20T09:00:00+07:00",
          readAt: null,
        },
      ],
    },
  ],
]);

function buildThreadResponse(
  userId: number,
  viewerIsAdmin: boolean,
  params: URLSearchParams
): SupportChatThread {
  const db = getMockDb();
  const targetUser = db.users.find((u) => u.id === userId);
  if (!targetUser) {
    throw mockError("NOT_FOUND", "Không tìm thấy người dùng.");
  }

  const beforeIdRaw = params.get("beforeId");
  const beforeId = beforeIdRaw ? Number(beforeIdRaw) : null;
  const size = Math.min(100, Math.max(1, Number(params.get("size") ?? "50") || 50));

  const conv = SUPPORT_BY_USER_ID.get(userId);
  if (!conv) {
    return {
      userId: targetUser.id,
      userName: targetUser.fullName,
      userAvatarUrl: targetUser.avatarUrl ?? null,
      userStatus: targetUser.status,
      conversationId: null,
      totalCount: 0,
      unreadCount: 0,
      hasMore: false,
      nextBeforeId: null,
      messages: [],
    };
  }

  const incomingRole = viewerIsAdmin ? "USER" : "ADMIN";
  const unreadCount = conv.messages.filter(
    (m) => m.senderRole === incomingRole && !m.readAt
  ).length;

  const eligible =
    beforeId && Number.isFinite(beforeId)
      ? conv.messages.filter((m) => m.id < beforeId)
      : conv.messages;
  const sliced = eligible.slice(-size);
  const hasMore = eligible.length > sliced.length;

  return {
    userId: targetUser.id,
    userName: targetUser.fullName,
    userAvatarUrl: targetUser.avatarUrl ?? null,
    userStatus: targetUser.status,
    conversationId: conv.conversationId,
    totalCount: conv.messages.length,
    unreadCount,
    hasMore,
    nextBeforeId: hasMore && sliced.length > 0 ? sliced[0].id : null,
    messages: sliced,
  };
}

function getOrCreateConversation(userId: number): MockSupportConversation {
  let conv = SUPPORT_BY_USER_ID.get(userId);
  if (!conv) {
    conv = {
      conversationId: ++nextSupportConvId,
      userId,
      createdAt: mockNowIso(),
      messages: [],
    };
    SUPPORT_BY_USER_ID.set(userId, conv);
  }
  return conv;
}

function extractMessageContent(
  body: Record<string, unknown>,
  hasAttachments: boolean
): string {
  const content = typeof body.content === "string" ? body.content.trim() : "";
  if ((!content && !hasAttachments) || content.length > 1000) {
    throw mockError("VALIDATION_ERROR", "Nội dung tin nhắn phải từ 1 đến 1000 ký tự.", {
      fields: { content: "Nội dung tin nhắn phải từ 1 đến 1000 ký tự." },
    });
  }
  return content;
}

// 1. User side
export function handleGetMySupportThread(
  authHeader: string | undefined,
  params: URLSearchParams
): SupportChatThread {
  const user = requireMockAuth(authHeader, [UserRole.USER, UserRole.ADMIN]);
  return buildThreadResponse(user.id, false, params);
}

export function handleSendMySupportMessage(
  authHeader: string | undefined,
  body: Record<string, unknown>
): SupportChatMessage {
  const user = requireMockAuth(authHeader, [UserRole.USER, UserRole.ADMIN]);
  const attachments = consumeMockChatAttachments(body.attachmentIds, user.id, "SUPPORT", user.id);
  const content = extractMessageContent(body, attachments.length > 0);
  const conv = getOrCreateConversation(user.id);

  const created: SupportChatMessage = {
    id: ++nextSupportMsgId,
    conversationId: conv.conversationId,
    senderId: user.id,
    senderName: user.fullName,
    senderAvatarUrl: user.avatarUrl ?? null,
    senderRole: "USER",
    content,
    attachments,
    createdAt: mockNowIso(),
    readAt: null,
  };
  conv.messages.push(created);

  publishSupportChatEvent({
    type: "MESSAGE_SENT",
    userId: user.id,
    conversationId: conv.conversationId,
    message: created,
  });

  return created;
}

export function handleMarkMySupportRead(
  authHeader: string | undefined
): MarkSupportChatReadResponse {
  const user = requireMockAuth(authHeader, [UserRole.USER, UserRole.ADMIN]);
  const conv = SUPPORT_BY_USER_ID.get(user.id);
  const nowIso = mockNowIso();
  if (!conv) return { updatedCount: 0, readAt: nowIso };

  let updatedCount = 0;
  for (const m of conv.messages) {
    if (m.senderRole === "ADMIN" && !m.readAt) {
      m.readAt = nowIso;
      updatedCount++;
    }
  }
  if (updatedCount > 0) {
    publishSupportChatEvent({
      type: "MESSAGES_READ",
      userId: user.id,
      conversationId: conv.conversationId,
      readerRole: "USER",
      readerId: user.id,
      readAt: nowIso,
      updatedCount,
    });
  }
  return { updatedCount, readAt: nowIso };
}

// 2. Admin side
export function handleAdminGetSupportConversations(
  authHeader: string | undefined,
  params: URLSearchParams
): AdminSupportConversationsResponse {
  requireMockAuth(authHeader, [UserRole.ADMIN]);
  const db = getMockDb();

  const filter = (params.get("filter") ?? "all").toLowerCase();
  const keyword = (params.get("keyword") ?? "").trim().toLowerCase();
  const size = Math.min(50, Math.max(1, Number(params.get("size") ?? "30") || 30));

  const allItems: AdminSupportConversationItem[] = [];
  for (const conv of SUPPORT_BY_USER_ID.values()) {
    const u = db.users.find((item) => item.id === conv.userId);
    const last = conv.messages[conv.messages.length - 1] ?? null;
    const unreadCount = conv.messages.filter(
      (m) => m.senderRole === "USER" && !m.readAt
    ).length;

    allItems.push({
      conversationId: conv.conversationId,
      userId: conv.userId,
      userName: u?.fullName ?? `Người dùng #${conv.userId}`,
      userEmail: u?.email ?? null,
      userAvatarUrl: u?.avatarUrl ?? null,
      userStatus: u?.status ?? null,
      lastMessageId: last?.id ?? null,
      lastMessageContent: last
        ? last.content.trim() || (last.attachments.length > 0 ? "[Hình ảnh]" : null)
        : null,
      lastMessageSenderRole: last?.senderRole ?? null,
      lastMessageAt: last?.createdAt ?? null,
      unreadCount,
      createdAt: conv.createdAt,
    });
  }

  const totalUnreadMessages = allItems.reduce((s, c) => s + c.unreadCount, 0);
  const totalUnreadConversations = allItems.filter(
    (c) => c.unreadCount > 0
  ).length;

  const filtered = allItems
    .filter((item) => {
      if (filter === "unread" && item.unreadCount <= 0) return false;
      if (keyword) {
        const hay = `${item.userName ?? ""} ${item.userEmail ?? ""} ${item.userId}`.toLowerCase();
        if (!hay.includes(keyword)) return false;
      }
      return true;
    })
    .sort(
      (a, b) =>
        Date.parse(b.lastMessageAt ?? b.createdAt) -
        Date.parse(a.lastMessageAt ?? a.createdAt)
    )
    .slice(0, size);

  return {
    totalUnreadMessages,
    totalUnreadConversations,
    conversations: filtered,
  };
}

export function handleAdminSearchSupportUsers(
  authHeader: string | undefined,
  params: URLSearchParams
): AdminSupportUserSearchItem[] {
  const admin = requireMockAuth(authHeader, [UserRole.ADMIN]);
  const db = getMockDb();

  const keyword = (params.get("keyword") ?? "").trim().toLowerCase();
  const size = Math.min(30, Math.max(1, Number(params.get("size") ?? "15") || 15));

  return db.users
    .filter((u) => u.id !== admin.id)
    .filter((u) => {
      if (!keyword) return true;
      const hay = `${u.fullName} ${u.email} ${u.id}`.toLowerCase();
      return hay.includes(keyword);
    })
    .slice(0, size)
    .map((u) => {
      const conv = SUPPORT_BY_USER_ID.get(u.id);
      const last = conv?.messages[conv.messages.length - 1] ?? null;
      const unreadCount = conv
        ? conv.messages.filter((m) => m.senderRole === "USER" && !m.readAt)
            .length
        : 0;
      return {
        userId: u.id,
        fullName: u.fullName,
        email: u.email,
        avatarUrl: u.avatarUrl ?? null,
        role: u.role,
        status: u.status,
        conversationId: conv?.conversationId ?? null,
        unreadCount,
        lastMessageAt: last?.createdAt ?? null,
      };
    });
}

export function handleAdminGetSupportUserThread(
  userId: number,
  authHeader: string | undefined,
  params: URLSearchParams
): SupportChatThread {
  requireMockAuth(authHeader, [UserRole.ADMIN]);
  return buildThreadResponse(userId, true, params);
}

export function handleAdminSendSupportMessage(
  userId: number,
  authHeader: string | undefined,
  body: Record<string, unknown>
): SupportChatMessage {
  const admin = requireMockAuth(authHeader, [UserRole.ADMIN]);
  if (userId === admin.id) {
    throw mockError("VALIDATION_ERROR", "Không thể tự nhắn tin cho chính mình.");
  }
  const db = getMockDb();
  const targetUser = db.users.find((u) => u.id === userId);
  if (!targetUser) {
    throw mockError("NOT_FOUND", "Không tìm thấy người dùng.");
  }

  const attachments = consumeMockChatAttachments(body.attachmentIds, admin.id, "SUPPORT", userId);
  const content = extractMessageContent(body, attachments.length > 0);
  const conv = getOrCreateConversation(userId);
  const created: SupportChatMessage = {
    id: ++nextSupportMsgId,
    conversationId: conv.conversationId,
    senderId: admin.id,
    senderName: "Quản trị viên OmniBid",
    senderAvatarUrl: admin.avatarUrl ?? null,
    senderRole: "ADMIN",
    content,
    attachments,
    createdAt: mockNowIso(),
    readAt: null,
  };
  conv.messages.push(created);

  publishSupportChatEvent({
    type: "MESSAGE_SENT",
    userId,
    conversationId: conv.conversationId,
    message: created,
  });

  return created;
}

export function handleAdminMarkSupportRead(
  userId: number,
  authHeader: string | undefined
): MarkSupportChatReadResponse {
  const admin = requireMockAuth(authHeader, [UserRole.ADMIN]);
  const conv = SUPPORT_BY_USER_ID.get(userId);
  const nowIso = mockNowIso();
  if (!conv) return { updatedCount: 0, readAt: nowIso };

  let updatedCount = 0;
  for (const m of conv.messages) {
    if (m.senderRole === "USER" && !m.readAt) {
      m.readAt = nowIso;
      updatedCount++;
    }
  }
  if (updatedCount > 0) {
    publishSupportChatEvent({
      type: "MESSAGES_READ",
      userId,
      conversationId: conv.conversationId,
      readerRole: "ADMIN",
      readerId: admin.id,
      readAt: nowIso,
      updatedCount,
    });
  }
  return { updatedCount, readAt: nowIso };
}
