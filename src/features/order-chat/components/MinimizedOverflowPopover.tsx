"use client";

import { Headphones, X } from "lucide-react";
import type { ChatThreadKey } from "../dock-state";
import { ChatAvatar } from "./ChatAvatar";

export interface MinimizedRailItem {
  key: ChatThreadKey;
  kind: "order" | "support";
  title: string;
  displayLine: string;
  avatarUrl: string | null;
  fallback: string;
  unreadCount: number;
  isSupportUserView: boolean;
}

export interface MinimizedOverflowPopoverProps {
  items: MinimizedRailItem[];
  onOpenItem: (key: ChatThreadKey) => void;
  onCloseItem: (key: ChatThreadKey) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export function MinimizedOverflowPopover({
  items,
  onOpenItem,
  onCloseItem,
  onMouseEnter,
  onMouseLeave,
}: MinimizedOverflowPopoverProps) {
  if (items.length === 0) return null;

  return (
    <div
      role="dialog"
      aria-label="Các đoạn chat thu nhỏ đang ẩn"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="chat-overflow-popover chat-popover-left-enter motion-reduce:animate-none pointer-events-auto absolute bottom-0 right-full z-50 mr-3"
    >
      {/* Mũi tên nhỏ chỉ sang nút +N bên phải */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-1.5 bottom-4 size-3 rotate-45 border-r border-t border-border-brand bg-surface"
      />

      <div className="relative overflow-hidden rounded-xl border border-border-brand bg-surface shadow-lg">
        <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-3 py-2">
          <span className="text-caption font-semibold text-text">
            Đoạn chat đang ẩn
          </span>
          <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-caption font-medium text-text-secondary tabular">
            {items.length}
          </span>
        </div>

        <ul className="max-h-72 overflow-y-auto divide-y divide-border-subtle py-1">
          {items.map((item) => (
            <li
              key={item.key}
              className="flex items-center gap-1 px-1.5 py-0.5"
            >
              <button
                type="button"
                onClick={() => onOpenItem(item.key)}
                title={item.displayLine}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-focus"
              >
                {item.isSupportUserView ? (
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600"
                  >
                    <Headphones className="size-4" />
                  </span>
                ) : (
                  <ChatAvatar
                    src={item.avatarUrl}
                    name={item.title}
                    fallback={item.fallback}
                    size="sm"
                  />
                )}

                <span className="min-w-0 flex-1 truncate text-small font-medium text-text">
                  {item.displayLine}
                </span>

                {item.unreadCount > 0 && (
                  <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-danger px-1.5 py-0.5 text-caption font-semibold text-text-inverse tabular">
                    {item.unreadCount > 99 ? "99+" : item.unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onCloseItem(item.key)}
                aria-label={`Đóng đoạn chat với ${item.title}`}
                title="Đóng"
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-text-tertiary transition-colors hover:bg-danger-bg hover:text-danger focus-visible:outline-2 focus-visible:outline-focus"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
