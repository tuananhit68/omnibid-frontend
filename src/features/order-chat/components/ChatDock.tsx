"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { SafeImage } from "@/components/ui/SafeImage";
import type { ChatConversationItem } from "@/lib/api/contract";
import { useSession } from "@/lib/auth/session";
import { isRouteHiddenForChatDock, useChatDock } from "../ChatDockContext";
import { useChatConversations } from "../conversations-hooks";
import { getChatInitials } from "../utils";
import { MiniChatWindow } from "./MiniChatWindow";

function MinimizedBubble({
  orderId,
  conversation,
  onOpen,
  onClose,
}: {
  orderId: number;
  conversation?: ChatConversationItem;
  onOpen: () => void;
  onClose: () => void;
}) {
  const unread = conversation?.unreadCount ?? 0;
  const label = conversation?.counterpartyName
    ? `${conversation.counterpartyName} (#${orderId})`
    : `Đơn hàng #${orderId}`;

  return (
    <div className="chat-bubble-enter motion-reduce:animate-none pointer-events-auto group relative">
      {unread > 0 && (
        <span
          aria-hidden="true"
          className="chat-bubble-unread-ring motion-reduce:animate-none pointer-events-none absolute inset-0 rounded-full border-2 border-danger/50"
        />
      )}

      <button
        type="button"
        onClick={onOpen}
        title={label}
        aria-label={`Mở lại trò chuyện ${label}${unread > 0 ? `, ${unread} tin chưa đọc` : ""}`}
        className="relative flex size-11 md:size-12 items-center justify-center overflow-hidden rounded-full border-2 border-border-brand bg-surface text-small font-semibold text-primary-700 shadow-md transition-transform duration-150 motion-reduce:transition-none hover:scale-105 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
      >
        {conversation?.productThumbnailUrl ? (
          <SafeImage
            src={conversation.productThumbnailUrl}
            alt=""
            fill
            sizes="48px"
            className="size-full object-cover"
          />
        ) : (
          <span>{getChatInitials(conversation?.counterpartyName)}</span>
        )}
      </button>

      {unread > 0 && (
        <span
          key={unread}
          aria-hidden="true"
          className="chat-badge-pop motion-reduce:animate-none pointer-events-none absolute -left-1 -top-1 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-danger px-1 text-caption font-semibold text-text-inverse tabular shadow-xs"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      )}

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label={`Đóng bong bóng trò chuyện ${label}`}
        title="Đóng"
        className="absolute -right-1 -top-1 inline-flex size-5 items-center justify-center rounded-full border border-border-brand bg-surface text-text-secondary shadow-xs opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 hover:bg-danger-bg hover:text-danger focus-visible:outline-2 focus-visible:outline-focus transition-opacity duration-150 motion-reduce:transition-none"
      >
        <X className="size-3" aria-hidden="true" />
      </button>
    </div>
  );
}

export function ChatDock() {
  const pathname = usePathname();
  const { isAuthenticated, isAdmin, ready } = useSession();
  const {
    expandedIds,
    minimizedIds,
    viewport,
    openChat,
    focusChat,
    minimizeChat,
    closeChat,
  } = useChatDock();

  const hidden =
    !ready || !isAuthenticated || isAdmin || isRouteHiddenForChatDock(pathname);

  const { data: convData } = useChatConversations("all", {
    enabled: !hidden && (expandedIds.length > 0 || minimizedIds.length > 0),
  });

  const conversationMap = useMemo(() => {
    const map = new Map<number, ChatConversationItem>();
    for (const item of convData?.conversations ?? []) {
      map.set(item.orderId, item);
    }
    return map;
  }, [convData]);

  if (hidden) return null;
  if (expandedIds.length === 0 && minimizedIds.length === 0) return null;

  // Mobile & split-screen (< 768px): 1 cửa sổ gọn hoặc cột bong bóng thu nhỏ không che nút bên trái
  if (viewport === "mobile") {
    const activeId = expandedIds[expandedIds.length - 1];
    if (activeId !== undefined) {
      return (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-end px-2 sm:px-3">
          <div className="pointer-events-auto w-full sm:w-85">
            <MiniChatWindow
              key={activeId}
              orderId={activeId}
              conversation={conversationMap.get(activeId)}
              isMobileSheet
              onFocus={() => focusChat(activeId)}
              onMinimize={() => minimizeChat(activeId)}
              onClose={() => closeChat(activeId)}
            />
          </div>
        </div>
      );
    }

    return (
      <div className="pointer-events-none fixed bottom-3 right-3 z-40 flex flex-col-reverse items-end gap-2">
        {minimizedIds.map((id) => (
          <MinimizedBubble
            key={id}
            orderId={id}
            conversation={conversationMap.get(id)}
            onOpen={() => openChat(id)}
            onClose={() => closeChat(id)}
          />
        ))}
      </div>
    );
  }

  // Desktop (>= 1024px: tối đa 2 cửa sổ) & Tablet (768–1023px: tối đa 1 cửa sổ)
  return (
    <div
      aria-label="Thanh trò chuyện nổi"
      className="pointer-events-none fixed bottom-0 right-4 z-40 flex flex-row-reverse items-end gap-3"
    >
      {minimizedIds.length > 0 && (
        <div className="mb-4 flex flex-col-reverse items-center gap-2.5">
          {minimizedIds.map((id) => (
            <MinimizedBubble
              key={id}
              orderId={id}
              conversation={conversationMap.get(id)}
              onOpen={() => openChat(id)}
              onClose={() => closeChat(id)}
            />
          ))}
        </div>
      )}

      {expandedIds.map((id) => (
        <div key={id} className="pointer-events-auto">
          <MiniChatWindow
            orderId={id}
            conversation={conversationMap.get(id)}
            onFocus={() => focusChat(id)}
            onMinimize={() => minimizeChat(id)}
            onClose={() => closeChat(id)}
          />
        </div>
      ))}
    </div>
  );
}
