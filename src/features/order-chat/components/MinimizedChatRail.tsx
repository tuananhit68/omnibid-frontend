"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MoreHorizontal, Trash2 } from "lucide-react";
import type { SupportChatThread } from "@/lib/api/contract";
import { cn } from "@/lib/cn";
import type { ChatThreadMeta } from "../ChatDockContext";
import { splitMinimizedChats, type ChatThreadKey } from "../dock-state";
import { MinimizedBubbleButton } from "./MinimizedBubbleButton";
import { MinimizedComposeButton } from "./MinimizedComposeButton";
import {
  MinimizedOverflowPopover,
  type MinimizedRailItem,
} from "./MinimizedOverflowPopover";

type RailPopover = "none" | "compose" | "overflow" | "more";

const HOVER_OPEN_DELAY_MS = 180;
const HOVER_CLOSE_DELAY_MS = 220;

export interface MinimizedChatRailProps {
  minimizedItems: MinimizedRailItem[];
  maxVisible: number;
  isAdmin: boolean;
  currentUserId: number;
  totalUnreadConversations: number;
  supportThread?: SupportChatThread;
  onOpenThread: (key: ChatThreadKey) => void;
  onCloseThread: (key: ChatThreadKey) => void;
  onClearMinimized: () => void;
  onSelectOrder: (orderId: number, meta?: ChatThreadMeta) => void;
  onSelectSupport: (userId: number, meta?: ChatThreadMeta) => void;
}

export function MinimizedChatRail({
  minimizedItems,
  maxVisible,
  isAdmin,
  currentUserId,
  totalUnreadConversations,
  supportThread,
  onOpenThread,
  onCloseThread,
  onClearMinimized,
  onSelectOrder,
  onSelectSupport,
}: MinimizedChatRailProps) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const hoverOpenTimerRef = useRef<number | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);

  const [activePopover, setActivePopover] = useState<RailPopover>("none");
  const [overflowPinned, setOverflowPinned] = useState(false);

  const {
    visibleKeys: visibleItems,
    overflowKeys: overflowItems,
    overflowCount,
  } = useMemo(
    () => splitMinimizedChats(minimizedItems, maxVisible),
    [minimizedItems, maxVisible]
  );

  // Đảo thứ tự hiển thị để đoạn chat vừa thu nhỏ nằm sát nút +N / tạo mới ở đáy cột
  const stackedVisibleItems = useMemo(
    () => [...visibleItems].reverse(),
    [visibleItems]
  );

  const overflowUnreadTotal = useMemo(
    () => overflowItems.reduce((sum, item) => sum + item.unreadCount, 0),
    [overflowItems]
  );

  const clearHoverTimers = useCallback(() => {
    if (hoverOpenTimerRef.current !== null) {
      window.clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);

  const closeAllPopovers = useCallback(() => {
    clearHoverTimers();
    setActivePopover("none");
    setOverflowPinned(false);
  }, [clearHoverTimers]);

  useEffect(() => clearHoverTimers, [clearHoverTimers]);

  useEffect(() => {
    if (activePopover === "none") return;

    const handleOutside = (e: MouseEvent) => {
      if (railRef.current && !railRef.current.contains(e.target as Node)) {
        closeAllPopovers();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAllPopovers();
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activePopover, closeAllPopovers]);

  const handleOverflowMouseEnter = () => {
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
    if (activePopover === "overflow" || activePopover === "compose") return;
    hoverOpenTimerRef.current = window.setTimeout(() => {
      hoverOpenTimerRef.current = null;
      setActivePopover("overflow");
    }, HOVER_OPEN_DELAY_MS);
  };

  const handleOverflowMouseLeave = () => {
    if (hoverOpenTimerRef.current !== null) {
      window.clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (overflowPinned) return;
    hoverCloseTimerRef.current = window.setTimeout(() => {
      hoverCloseTimerRef.current = null;
      setActivePopover((prev) => (prev === "overflow" ? "none" : prev));
    }, HOVER_CLOSE_DELAY_MS);
  };

  const showOverflowPopover =
    activePopover === "overflow" && overflowCount > 0;
  const showMoreMenu =
    activePopover === "more" && minimizedItems.length >= 2;

  return (
    <div
      ref={railRef}
      aria-label="Thanh bóng chat thu nhỏ"
      className="group/rail chat-rail-stack pointer-events-none fixed bottom-3 right-3 z-40 flex flex-col items-end gap-2 md:bottom-4 md:right-4 md:gap-2.5"
    >
      {/* 4. Nút ... trên cùng (chỉ hiện khi có >= 2 bóng thu nhỏ) */}
      {minimizedItems.length >= 2 && (
        <div className="pointer-events-auto relative">
          <button
            type="button"
            onClick={() =>
              setActivePopover((prev) => (prev === "more" ? "none" : "more"))
            }
            aria-label="Tùy chọn bóng chat thu nhỏ"
            aria-expanded={showMoreMenu}
            aria-haspopup="menu"
            title="Tùy chọn"
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-full border border-border-brand bg-surface text-text-secondary shadow-md transition-all duration-150 motion-reduce:transition-none hover:bg-surface-subtle hover:text-text focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-focus",
              showMoreMenu
                ? "opacity-100"
                : "opacity-100 md:opacity-0 md:group-hover/rail:opacity-100"
            )}
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </button>

          {showMoreMenu && (
            <div
              role="menu"
              aria-label="Tùy chọn đoạn chat thu nhỏ"
              className="chat-popover-left-enter motion-reduce:animate-none absolute right-full top-0 z-50 mr-2.5 w-60 rounded-xl border border-border-brand bg-surface p-1.5 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onClearMinimized();
                  closeAllPopovers();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-small font-medium text-danger transition-colors hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-focus"
              >
                <Trash2 className="size-4 shrink-0" aria-hidden="true" />
                <span>Đóng tất cả đoạn chat thu nhỏ</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3. Các bóng avatar thu nhỏ hiển thị trực tiếp */}
      {stackedVisibleItems.map((item) => (
        <MinimizedBubbleButton
          key={item.key}
          item={item}
          onOpen={() => {
            closeAllPopovers();
            onOpenThread(item.key);
          }}
          onClose={() => onCloseThread(item.key)}
        />
      ))}

      {/* 2. Nút gộp +N khi vượt giới hạn hiển thị */}
      {overflowCount > 0 && (
        <div
          className="pointer-events-auto relative"
          onMouseEnter={handleOverflowMouseEnter}
          onMouseLeave={handleOverflowMouseLeave}
        >
          <button
            type="button"
            onClick={() => {
              clearHoverTimers();
              if (showOverflowPopover && overflowPinned) {
                setActivePopover("none");
                setOverflowPinned(false);
              } else {
                setActivePopover("overflow");
                setOverflowPinned(true);
              }
            }}
            aria-label={`Xem thêm ${overflowCount} đoạn chat thu nhỏ đang ẩn`}
            aria-expanded={showOverflowPopover}
            aria-haspopup="dialog"
            title={`+${overflowCount} đoạn chat khác`}
            className={cn(
              "relative flex size-11 md:size-12 items-center justify-center rounded-full border border-border-brand text-small font-semibold tabular ring-2 ring-surface shadow-md transition-transform duration-150 motion-reduce:transition-none hover:scale-105 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
              showOverflowPopover
                ? "bg-primary-600 text-text-inverse"
                : "bg-surface-muted text-text hover:bg-surface-strong"
            )}
          >
            <span>+{overflowCount}</span>
          </button>

          {overflowUnreadTotal > 0 && (
            <span
              aria-hidden="true"
              className="chat-badge-pop motion-reduce:animate-none pointer-events-none absolute -bottom-0.5 -right-0.5 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-danger px-1 text-caption font-semibold text-text-inverse tabular shadow-xs"
            >
              {overflowUnreadTotal > 99 ? "99+" : overflowUnreadTotal}
            </span>
          )}

          {showOverflowPopover && (
            <MinimizedOverflowPopover
              items={overflowItems}
              onOpenItem={(key) => {
                closeAllPopovers();
                onOpenThread(key);
              }}
              onCloseItem={(key) => {
                onCloseThread(key);
                if (overflowItems.length <= 1) closeAllPopovers();
              }}
              onMouseEnter={handleOverflowMouseEnter}
              onMouseLeave={handleOverflowMouseLeave}
            />
          )}
        </div>
      )}

      {/* 1. Nút mở danh sách / tạo đoạn chat mới (dưới cùng) */}
      <MinimizedComposeButton
        open={activePopover === "compose"}
        isAdmin={isAdmin}
        currentUserId={currentUserId}
        totalUnreadConversations={totalUnreadConversations}
        supportThread={supportThread}
        onToggle={() => {
          clearHoverTimers();
          setOverflowPinned(false);
          setActivePopover((prev) => (prev === "compose" ? "none" : "compose"));
        }}
        onClose={closeAllPopovers}
        onSelectOrder={onSelectOrder}
        onSelectSupport={onSelectSupport}
      />
    </div>
  );
}
