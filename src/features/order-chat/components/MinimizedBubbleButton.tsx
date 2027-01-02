"use client";

import { Headphones, X } from "lucide-react";
import { ChatAvatar } from "./ChatAvatar";
import type { MinimizedRailItem } from "./MinimizedOverflowPopover";

export interface MinimizedBubbleButtonProps {
  item: MinimizedRailItem;
  onOpen: () => void;
  onClose: () => void;
}

export function MinimizedBubbleButton({
  item,
  onOpen,
  onClose,
}: MinimizedBubbleButtonProps) {
  return (
    <div className="chat-bubble-enter motion-reduce:animate-none pointer-events-auto group/bubble relative">
      {/* Tooltip tên ngắn bên trái khi hover trên desktop */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-full top-1/2 mr-2.5 hidden max-w-44 -translate-y-1/2 truncate whitespace-nowrap rounded-lg border border-border-brand bg-surface px-2.5 py-1 text-caption font-medium text-text shadow-md md:group-hover/bubble:block"
      >
        {item.displayLine}
      </span>

      {item.unreadCount > 0 && (
        <span
          aria-hidden="true"
          className="chat-bubble-unread-ring motion-reduce:animate-none pointer-events-none absolute inset-0 rounded-full border-2 border-danger/50"
        />
      )}

      <button
        type="button"
        onClick={onOpen}
        title={item.displayLine}
        aria-label={`Mở lại trò chuyện ${item.displayLine}${item.unreadCount > 0 ? `, ${item.unreadCount} tin chưa đọc` : ""}`}
        className="relative flex size-11 md:size-12 items-center justify-center overflow-hidden rounded-full border border-border-brand bg-surface ring-2 ring-surface shadow-md transition-transform duration-150 motion-reduce:transition-none hover:scale-105 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
      >
        {item.isSupportUserView ? (
          <Headphones
            className="size-5 text-primary-600"
            aria-hidden="true"
          />
        ) : (
          <ChatAvatar
            src={item.avatarUrl}
            name={item.title}
            fallback={item.fallback}
            size="full"
          />
        )}
      </button>

      {/* Chỉ hiện badge số tin chưa đọc thật (KHÔNG chấm xanh online giả) */}
      {item.unreadCount > 0 && (
        <span
          key={item.unreadCount}
          aria-hidden="true"
          className="chat-badge-pop motion-reduce:animate-none pointer-events-none absolute -bottom-0.5 -right-0.5 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-danger px-1 text-caption font-semibold text-text-inverse tabular shadow-xs"
        >
          {item.unreadCount > 99 ? "99+" : item.unreadCount}
        </span>
      )}

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label={`Đóng đoạn chat với ${item.title}`}
        title="Đóng"
        className="absolute -right-1 -top-1 inline-flex size-5 items-center justify-center rounded-full border border-border-brand bg-surface text-text-secondary shadow-xs opacity-100 md:opacity-0 md:group-hover/bubble:opacity-100 focus-visible:opacity-100 hover:bg-danger-bg hover:text-danger focus-visible:outline-2 focus-visible:outline-focus transition-opacity duration-150 motion-reduce:transition-none"
      >
        <X className="size-3" aria-hidden="true" />
      </button>
    </div>
  );
}
