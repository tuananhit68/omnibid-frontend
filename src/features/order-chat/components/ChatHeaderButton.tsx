"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Lock, MessageCircle, Package } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SafeImage } from "@/components/ui/SafeImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { useDialogFocusTrap } from "@/components/ui/useDialogFocusTrap";
import { ApiError } from "@/lib/api/types";
import { useSession } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import {
  isRouteHiddenForChatDock,
  useChatDock,
} from "../ChatDockContext";
import type { ChatConversationFilter } from "../conversations-api";
import { useChatConversations } from "../conversations-hooks";

const FILTER_TABS: Array<{ value: ChatConversationFilter; label: string }> = [
  { value: "all", label: "Tất cả" },
  { value: "open", label: "Đang mở" },
  { value: "unread", label: "Chưa đọc" },
];

export interface ChatHeaderButtonProps {
  className?: string;
}

export function ChatHeaderButton({ className }: ChatHeaderButtonProps) {
  const { isAuthenticated, isAdmin, ready } = useSession();
  const pathname = usePathname();
  const { openChat } = useChatDock();
  const popoverId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const [openedPathname, setOpenedPathname] = useState<string | null>(null);
  const [filter, setFilter] = useState<ChatConversationFilter>("all");
  const open = openedPathname === pathname;
  const closePopover = useCallback(() => setOpenedPathname(null), []);

  const isUser =
    ready && isAuthenticated && !isAdmin && !isRouteHiddenForChatDock(pathname);

  // Luôn giữ query mặc định "all" ở nền để đồng bộ badge tổng chưa đọc
  const badgeQuery = useChatConversations("all", { enabled: isUser });
  const listQuery = useChatConversations(filter, { enabled: isUser && open });

  useDialogFocusTrap(open, popoverRef, closePopover, { lockScroll: false });

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        closePopover();
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open, closePopover]);

  if (!isUser) return null;

  const totalUnreadMessages = badgeQuery.data?.totalUnreadMessages ?? 0;
  const totalUnreadConversations = badgeQuery.data?.totalUnreadConversations ?? 0;
  const badgeCount = totalUnreadMessages;
  const badgeLabel = badgeCount > 99 ? "99+" : String(badgeCount);
  const items = listQuery.data?.conversations ?? [];

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() =>
          setOpenedPathname((prev) => (prev === pathname ? null : pathname))
        }
        aria-label={
          badgeCount > 0
            ? `Tin nhắn đơn hàng (${badgeCount} tin chưa đọc trong ${totalUnreadConversations} cuộc trò chuyện)`
            : "Tin nhắn đơn hàng"
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={popoverId}
        className={cn(
          "relative inline-flex size-11 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
          open
            ? "bg-primary-50 text-primary-600"
            : "text-text-secondary hover:bg-surface-subtle hover:text-text"
        )}
      >
        <MessageCircle className="size-5" aria-hidden="true" />
        {badgeCount > 0 && (
          <span
            key={badgeCount}
            aria-hidden="true"
            className="chat-badge-pop motion-reduce:animate-none absolute right-1 top-1 inline-flex min-w-4.5 h-4.5 items-center justify-center rounded-full bg-danger px-1 text-caption font-semibold leading-none text-text-inverse tabular"
          >
            {badgeLabel}
          </span>
        )}
      </button>

      {open && (
        <div
          ref={popoverRef}
          id={popoverId}
          role="dialog"
          aria-label="Tin nhắn đơn hàng"
          className="chat-popover-enter motion-reduce:animate-none origin-top-right fixed inset-x-3 top-16 z-50 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-90 rounded-xl border border-border-brand bg-surface shadow-md overflow-hidden"
        >
          <div className="space-y-2.5 border-b border-border-subtle px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-h4 text-text">Tin nhắn đơn hàng</h2>
              {totalUnreadConversations > 0 && (
                <span className="inline-flex items-center rounded-full bg-primary-50 px-2 py-0.5 text-caption font-semibold text-primary-700 tabular">
                  {totalUnreadConversations} chưa đọc
                </span>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Lọc cuộc trò chuyện"
              className="flex items-center gap-1 rounded-lg bg-surface-subtle p-1"
            >
              {FILTER_TABS.map((tab) => {
                const active = filter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.value)}
                    className={cn(
                      "flex-1 rounded-md border px-2.5 py-1.5 text-caption transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-focus",
                      active
                        ? "border-primary-200 bg-primary-50 text-primary-700 font-semibold shadow-xs"
                        : "border-transparent text-text-secondary font-medium hover:bg-surface hover:text-text"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-border-subtle">
            {listQuery.isLoading ? (
              <div className="p-3.5 space-y-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <Skeleton className="size-11 rounded-lg shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3.5 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : listQuery.isError ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-small text-text-secondary">
                  {listQuery.error instanceof ApiError
                    ? getErrorMessage(
                        listQuery.error.code,
                        listQuery.error.message
                      )
                    : getErrorMessage("INTERNAL_ERROR")}
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void listQuery.refetch()}
                >
                  Thử lại
                </Button>
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-8 text-center space-y-2">
                <div className="flex size-10 items-center justify-center rounded-full bg-surface-subtle text-text-tertiary">
                  <MessageCircle className="size-5" aria-hidden="true" />
                </div>
                <p className="text-small text-text-secondary">
                  {filter === "unread"
                    ? "Không có tin nhắn chưa đọc"
                    : filter === "open"
                      ? "Không có phòng chat nào đang mở"
                      : "Bạn chưa có cuộc trò chuyện đơn hàng nào"}
                </p>
              </div>
            ) : (
              items.map((item) => {
                const isUnread = item.unreadCount > 0;
                const roleLabel =
                  item.counterpartyRole === "SELLER"
                    ? "Người bán"
                    : "Người mua";
                const activityTime = item.lastMessageAt ?? item.orderCreatedAt;

                return (
                  <button
                    key={item.orderId}
                    type="button"
                    onClick={() => {
                      openChat(item.orderId);
                      closePopover();
                    }}
                    className={cn(
                      "flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-focus",
                      isUnread
                        ? "bg-primary-50/40 hover:bg-primary-50/70"
                        : "bg-surface hover:bg-surface-subtle"
                    )}
                  >
                    <div className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-border-subtle bg-surface-subtle">
                      {item.productThumbnailUrl ? (
                        <SafeImage
                          src={item.productThumbnailUrl}
                          alt=""
                          fill
                          sizes="44px"
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-text-tertiary">
                          <Package className="size-5" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={cn(
                            "truncate text-small text-text",
                            isUnread ? "font-semibold" : "font-medium"
                          )}
                        >
                          {item.counterpartyName || roleLabel}
                        </p>
                        <time
                          dateTime={activityTime}
                          className="shrink-0 text-caption text-text-tertiary tabular"
                        >
                          {formatDateTime(activityTime, "DD/MM HH:mm")}
                        </time>
                      </div>

                      <div className="flex items-center gap-1.5 text-caption text-text-tertiary">
                        <span className="tabular font-medium text-text-secondary">
                          #{item.orderId}
                        </span>
                        <span>·</span>
                        <span>{roleLabel}</span>
                        <span>·</span>
                        <span
                          className={
                            item.isOpen
                              ? "text-success-strong font-medium"
                              : "inline-flex items-center gap-0.5 text-neutral"
                          }
                        >
                          {!item.isOpen && (
                            <Lock className="size-2.5" aria-hidden="true" />
                          )}
                          {item.isOpen ? "Đang mở" : "Đã đóng"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <p
                          className={cn(
                            "truncate text-caption",
                            isUnread
                              ? "font-medium text-text"
                              : "text-text-secondary"
                          )}
                        >
                          {item.lastMessageContent || "Chưa có tin nhắn"}
                        </p>
                        {isUnread && (
                          <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-primary-600 px-1.5 py-0.5 text-caption font-semibold text-text-inverse tabular">
                            {item.unreadCount > 99 ? "99+" : item.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
