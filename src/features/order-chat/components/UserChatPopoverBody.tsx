"use client";

import { useMemo, useState } from "react";
import { Headphones, Lock, MessageCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import type { SupportChatThread } from "@/lib/api/contract";
import { ApiError } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import type { ChatThreadMeta } from "../ChatDockContext";
import type { ChatConversationFilter } from "../conversations-api";
import { useChatConversations } from "../conversations-hooks";
import { ChatAvatar } from "./ChatAvatar";

const FILTER_TABS: Array<{ value: ChatConversationFilter; label: string }> = [
  { value: "all", label: "Tất cả" },
  { value: "open", label: "Đang mở" },
  { value: "unread", label: "Chưa đọc" },
];

export interface UserChatPopoverBodyProps {
  currentUserId: number;
  totalUnreadConversations: number;
  supportThread?: SupportChatThread;
  onSelectOrder: (orderId: number, meta?: ChatThreadMeta) => void;
  onSelectSupport: (userId: number, meta?: ChatThreadMeta) => void;
}

export function UserChatPopoverBody({
  currentUserId,
  totalUnreadConversations,
  supportThread,
  onSelectOrder,
  onSelectSupport,
}: UserChatPopoverBodyProps) {
  const [filter, setFilter] = useState<ChatConversationFilter>("all");
  const [keyword, setKeyword] = useState("");
  const listQuery = useChatConversations(filter, { enabled: true });

  const trimmedKw = keyword.trim().toLowerCase();
  const filteredItems = useMemo(() => {
    const raw = listQuery.data?.conversations ?? [];
    if (!trimmedKw) return raw;
    return raw.filter((item) => {
      const hay = `${item.counterpartyName} #${item.orderId} ${item.productTitle} ${item.lastMessageContent ?? ""}`.toLowerCase();
      return hay.includes(trimmedKw);
    });
  }, [listQuery.data?.conversations, trimmedKw]);

  const supportUnread = supportThread?.unreadCount ?? 0;
  const lastSupportMsg =
    supportThread && supportThread.messages.length > 0
      ? supportThread.messages[supportThread.messages.length - 1]
      : null;
  const showPinnedSupport =
    !trimmedKw ||
    "quản trị viên omnibid hỗ trợ trực tuyến admin support".includes(trimmedKw);

  return (
    <>
      <div className="space-y-2.5 border-b border-border-subtle px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-h4 text-text">Tin nhắn</h2>
          {totalUnreadConversations > 0 && (
            <span className="inline-flex items-center rounded-full bg-primary-50 px-2 py-0.5 text-caption font-semibold text-primary-700 tabular">
              {totalUnreadConversations} chưa đọc
            </span>
          )}
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-tertiary"
            aria-hidden="true"
          />
          <input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            aria-label="Tìm đoạn chat, đơn hàng"
            placeholder="Tìm đoạn chat, đơn hàng..."
            className="h-9 w-full rounded-lg border border-border-strong bg-surface-subtle pl-9 pr-3 text-small text-text placeholder:text-text-placeholder focus-visible:border-primary-600 focus-visible:bg-surface focus-visible:outline-2 focus-visible:outline-focus"
          />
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
        {/* Ghim cố định 1 dòng hỗ trợ Quản trị viên ở trên cùng */}
        {showPinnedSupport && (
          <button
            type="button"
            onClick={() => onSelectSupport(currentUserId)}
            className={cn(
              "flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-focus",
              supportUnread > 0
                ? "bg-primary-50/50 hover:bg-primary-50/80"
                : "bg-surface-subtle/40 hover:bg-surface-subtle"
            )}
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600 border border-border-brand">
              <Headphones className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-small font-semibold text-text">
                  Quản trị viên OmniBid
                </p>
                {lastSupportMsg && (
                  <time
                    dateTime={lastSupportMsg.createdAt}
                    className="shrink-0 text-caption text-text-tertiary tabular"
                  >
                    {formatDateTime(lastSupportMsg.createdAt, "DD/MM HH:mm")}
                  </time>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-sm bg-success-bg px-1.5 py-0.5 text-caption font-medium text-success-strong">
                  Hỗ trợ trực tuyến
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <p
                  className={cn(
                    "truncate text-caption",
                    supportUnread > 0
                      ? "font-medium text-text"
                      : "text-text-secondary"
                  )}
                >
                  {lastSupportMsg
                    ? lastSupportMsg.content.trim()
                      ? lastSupportMsg.content
                      : lastSupportMsg.attachments.length > 0
                        ? "[Hình ảnh]"
                        : "Nhắn tin trực tiếp cho đội ngũ hỗ trợ"
                    : "Nhắn tin trực tiếp cho đội ngũ hỗ trợ"}
                </p>
                {supportUnread > 0 && (
                  <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-danger px-1.5 py-0.5 text-caption font-semibold text-text-inverse tabular">
                    {supportUnread > 99 ? "99+" : supportUnread}
                  </span>
                )}
              </div>
            </div>
          </button>
        )}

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
                ? getErrorMessage(listQuery.error.code, listQuery.error.message)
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
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-6 text-center space-y-1.5">
            <MessageCircle
              className="size-5 text-text-tertiary"
              aria-hidden="true"
            />
            <p className="text-caption text-text-secondary">
              {trimmedKw
                ? "Không tìm thấy cuộc trò chuyện đơn hàng nào phù hợp"
                : filter === "unread"
                  ? "Không có tin nhắn đơn hàng chưa đọc"
                  : filter === "open"
                    ? "Không có phòng chat đơn hàng nào đang mở"
                    : "Chưa có cuộc trò chuyện đơn hàng nào"}
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const isUnread = item.unreadCount > 0;
            const roleLabel =
              item.counterpartyRole === "SELLER" ? "Người bán" : "Người mua";
            const activityTime = item.lastMessageAt ?? item.orderCreatedAt;

            return (
              <button
                key={item.orderId}
                type="button"
                onClick={() =>
                  onSelectOrder(item.orderId, {
                    title: item.counterpartyName || roleLabel,
                    avatarUrl:
                      item.counterpartyAvatarUrl ??
                      item.productThumbnailUrl ??
                      null,
                  })
                }
                className={cn(
                  "flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-focus",
                  isUnread
                    ? "bg-primary-50/40 hover:bg-primary-50/70"
                    : "bg-surface hover:bg-surface-subtle"
                )}
              >
                <ChatAvatar
                  src={item.counterpartyAvatarUrl ?? item.productThumbnailUrl}
                  name={item.counterpartyName || roleLabel}
                  fallback="ĐH"
                  size="lg"
                />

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
                      {item.lastMessageContent?.trim()
                        ? item.lastMessageContent
                        : item.lastMessageAt
                          ? "[Hình ảnh]"
                          : "Chưa có tin nhắn"}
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
    </>
  );
}
