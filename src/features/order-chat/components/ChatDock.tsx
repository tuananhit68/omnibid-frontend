"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import type {
  AdminSupportConversationItem,
  ChatConversationItem,
} from "@/lib/api/contract";
import { useSession } from "@/lib/auth/session";
import { isRouteHiddenForChatDock, useChatDock } from "../ChatDockContext";
import { useChatConversations } from "../conversations-hooks";
import { parseChatThreadKey, type ChatThreadKey } from "../dock-state";
import {
  useAdminSupportConversations,
  useMySupportThreadSummary,
} from "../support-hooks";
import { MiniChatWindow } from "./MiniChatWindow";
import { MinimizedChatRail } from "./MinimizedChatRail";
import type { MinimizedRailItem } from "./MinimizedOverflowPopover";
import { SupportMiniChatWindow } from "./SupportMiniChatWindow";

export function ChatDock() {
  const pathname = usePathname();
  const { user, isAuthenticated, isAdmin, ready } = useSession();
  const {
    expandedKeys,
    minimizedKeys,
    threadMeta,
    viewport,
    maxVisibleMinimized,
    openThread,
    focusThread,
    minimizeThread,
    closeThread,
    clearMinimizedThreads,
    openChat,
    openSupport,
  } = useChatDock();

  const hidden =
    !ready ||
    !isAuthenticated ||
    !user?.id ||
    isRouteHiddenForChatDock(pathname);
  const hasAnyThreads = expandedKeys.length > 0 || minimizedKeys.length > 0;

  const { data: orderConvData } = useChatConversations("all", {
    enabled: !hidden && !isAdmin && hasAnyThreads,
  });
  const { data: mySupportData } = useMySupportThreadSummary(
    !hidden && !isAdmin && hasAnyThreads
  );
  const { data: adminSupportData } = useAdminSupportConversations(
    "all",
    "",
    !hidden && isAdmin && hasAnyThreads
  );

  const orderConvMap = useMemo(() => {
    const map = new Map<number, ChatConversationItem>();
    for (const item of orderConvData?.conversations ?? []) {
      map.set(item.orderId, item);
    }
    return map;
  }, [orderConvData]);

  const adminSupportMap = useMemo(() => {
    const map = new Map<number, AdminSupportConversationItem>();
    for (const item of adminSupportData?.conversations ?? []) {
      map.set(item.userId, item);
    }
    return map;
  }, [adminSupportData]);

  const minimizedItems = useMemo<MinimizedRailItem[]>(() => {
    const items: MinimizedRailItem[] = [];
    for (const key of minimizedKeys) {
      const parsed = parseChatThreadKey(key);
      if (!parsed) continue;
      const meta = threadMeta[key];

      if (parsed.kind === "support") {
        const conv = adminSupportMap.get(parsed.userId);
        const title = isAdmin
          ? conv?.userName?.trim() ||
            meta?.title?.trim() ||
            `Người dùng #${parsed.userId}`
          : "Quản trị viên OmniBid";
        items.push({
          key,
          kind: "support",
          title,
          displayLine: title,
          avatarUrl: isAdmin
            ? (conv?.userAvatarUrl ?? meta?.avatarUrl ?? null)
            : null,
          fallback: "ND",
          unreadCount: isAdmin
            ? (conv?.unreadCount ?? 0)
            : (mySupportData?.unreadCount ?? 0),
          isSupportUserView: !isAdmin,
        });
        continue;
      }

      const conv = orderConvMap.get(parsed.orderId);
      const counterpartyName =
        conv?.counterpartyName?.trim() || meta?.title?.trim() || "";
      const title = counterpartyName || `Đơn hàng #${parsed.orderId}`;
      items.push({
        key,
        kind: "order",
        title,
        displayLine: counterpartyName
          ? `Đơn #${parsed.orderId} · ${counterpartyName}`
          : `Đơn #${parsed.orderId}`,
        avatarUrl:
          conv?.counterpartyAvatarUrl ??
          meta?.avatarUrl ??
          conv?.productThumbnailUrl ??
          null,
        fallback: "ĐH",
        unreadCount: conv?.unreadCount ?? 0,
        isSupportUserView: false,
      });
    }
    return items;
  }, [
    adminSupportMap,
    isAdmin,
    minimizedKeys,
    mySupportData,
    orderConvMap,
    threadMeta,
  ]);

  if (hidden || !user) return null;

  const totalUnreadConversations = isAdmin
    ? (adminSupportData?.totalUnreadConversations ?? 0)
    : (orderConvData?.totalUnreadConversations ?? 0) +
      ((mySupportData?.unreadCount ?? 0) > 0 ? 1 : 0);

  const renderWindow = (key: ChatThreadKey, isMobileSheet = false) => {
    const parsed = parseChatThreadKey(key);
    if (!parsed) return null;
    if (parsed.kind === "order") {
      return (
        <MiniChatWindow
          key={key}
          orderId={parsed.orderId}
          conversation={orderConvMap.get(parsed.orderId)}
          isMobileSheet={isMobileSheet}
          onFocus={() => focusThread(key)}
          onMinimize={() => minimizeThread(key)}
          onClose={() => closeThread(key)}
        />
      );
    }
    return (
      <SupportMiniChatWindow
        key={key}
        userId={parsed.userId}
        conversation={adminSupportMap.get(parsed.userId)}
        isMobileSheet={isMobileSheet}
        onFocus={() => focusThread(key)}
        onMinimize={() => minimizeThread(key)}
        onClose={() => closeThread(key)}
      />
    );
  };

  if (viewport === "mobile") {
    const activeKey = expandedKeys[expandedKeys.length - 1];
    if (activeKey) {
      return (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-end">
          <div className="pointer-events-auto w-full">
            {renderWindow(activeKey, true)}
          </div>
        </div>
      );
    }

    return (
      <MinimizedChatRail
        minimizedItems={minimizedItems}
        maxVisible={maxVisibleMinimized}
        isAdmin={isAdmin}
        currentUserId={user.id}
        totalUnreadConversations={totalUnreadConversations}
        supportThread={mySupportData}
        onOpenThread={openThread}
        onCloseThread={closeThread}
        onClearMinimized={clearMinimizedThreads}
        onSelectOrder={openChat}
        onSelectSupport={openSupport}
      />
    );
  }

  return (
    <>
      {expandedKeys.length > 0 && (
        <div
          aria-label="Cửa sổ trò chuyện nổi"
          className="pointer-events-none fixed bottom-0 right-19 z-40 flex flex-row-reverse items-end gap-3"
        >
          {expandedKeys.map((key) => (
            <div key={key} className="pointer-events-auto">
              {renderWindow(key, false)}
            </div>
          ))}
        </div>
      )}

      <MinimizedChatRail
        minimizedItems={minimizedItems}
        maxVisible={maxVisibleMinimized}
        isAdmin={isAdmin}
        currentUserId={user.id}
        totalUnreadConversations={totalUnreadConversations}
        supportThread={mySupportData}
        onOpenThread={openThread}
        onCloseThread={closeThread}
        onClearMinimized={clearMinimizedThreads}
        onSelectOrder={openChat}
        onSelectSupport={openSupport}
      />
    </>
  );
}
