"use client";

import { useState } from "react";
import { MessageCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ApiError } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import { USER_ROLE_LABEL, UserStatus } from "@/types/enums";
import { useDebouncedValue } from "@/features/admin/shared/useDebouncedValue";
import type { ChatThreadMeta } from "../ChatDockContext";
import type { AdminSupportFilter } from "../support-api";
import {
  useAdminSupportConversations,
  useAdminSupportUserSearch,
} from "../support-hooks";
import { ChatAvatar } from "./ChatAvatar";

const ADMIN_TABS: Array<{ value: AdminSupportFilter; label: string }> = [
  { value: "all", label: "Tất cả" },
  { value: "unread", label: "Chưa đọc" },
];

export interface AdminChatPopoverBodyProps {
  totalUnreadConversations: number;
  onSelectUser: (userId: number, meta?: ChatThreadMeta) => void;
}

export function AdminChatPopoverBody({
  totalUnreadConversations,
  onSelectUser,
}: AdminChatPopoverBodyProps) {
  const [filter, setFilter] = useState<AdminSupportFilter>("all");
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebouncedValue(keyword, 250);
  const isSearching = debouncedKeyword.trim().length > 0;

  const userSearchQuery = useAdminSupportUserSearch(
    debouncedKeyword,
    isSearching
  );
  const convQuery = useAdminSupportConversations(filter, "", !isSearching);

  const searchResults = userSearchQuery.data ?? [];
  const conversations = convQuery.data?.conversations ?? [];

  return (
    <>
      <div className="space-y-2.5 border-b border-border-subtle px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-h4 text-text">Tin nhắn hỗ trợ</h2>
          {totalUnreadConversations > 0 && (
            <span className="inline-flex items-center rounded-full bg-primary-50 px-2 py-0.5 text-caption font-semibold text-primary-700 tabular">
              {totalUnreadConversations} chưa đọc
            </span>
          )}
        </div>

        {/* Ô tìm kiếm bất kỳ user nào (tên, email, ID) */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-tertiary"
            aria-hidden="true"
          />
          <input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            aria-label="Tìm người dùng để nhắn tin"
            placeholder="Tìm người dùng (tên, email, ID)..."
            className="h-9 w-full rounded-lg border border-border-strong bg-surface-subtle pl-9 pr-3 text-small text-text placeholder:text-text-placeholder focus-visible:border-primary-600 focus-visible:bg-surface focus-visible:outline-2 focus-visible:outline-focus"
          />
        </div>

        {!isSearching && (
          <div
            role="tablist"
            aria-label="Lọc cuộc hội thoại hỗ trợ"
            className="flex items-center gap-1 rounded-lg bg-surface-subtle p-1"
          >
            {ADMIN_TABS.map((tab) => {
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
        )}
      </div>

      <div className="max-h-96 overflow-y-auto divide-y divide-border-subtle">
        {isSearching ? (
          userSearchQuery.isLoading ? (
            <div className="p-3.5 space-y-2.5">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : userSearchQuery.isError ? (
            <div className="p-5 text-center space-y-2">
              <p className="text-small text-text-secondary">
                {userSearchQuery.error instanceof ApiError
                  ? getErrorMessage(
                      userSearchQuery.error.code,
                      userSearchQuery.error.message
                    )
                  : "Không thể tìm kiếm người dùng."}
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void userSearchQuery.refetch()}
              >
                Thử lại
              </Button>
            </div>
          ) : searchResults.length === 0 ? (
            <div className="px-4 py-8 text-center text-small text-text-secondary">
              Không tìm thấy người dùng phù hợp với &ldquo;{debouncedKeyword.trim()}&rdquo;.
            </div>
          ) : (
            searchResults.map((u) => (
              <button
                key={u.userId}
                type="button"
                onClick={() =>
                  onSelectUser(u.userId, {
                    title: u.fullName || `USR-${u.userId}`,
                    avatarUrl: u.avatarUrl ?? null,
                  })
                }
                className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-focus"
              >
                <ChatAvatar
                  src={u.avatarUrl}
                  name={u.fullName}
                  fallback="ND"
                  size="md"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-small font-semibold text-text">
                      {u.fullName || `USR-${u.userId}`}
                    </span>
                    <span className="shrink-0 text-caption text-text-tertiary tabular">
                      #{u.userId}
                    </span>
                    {u.status === UserStatus.BANNED && (
                      <StatusBadge statusType="user" value={UserStatus.BANNED} />
                    )}
                  </div>
                  <p className="truncate text-caption text-text-secondary">
                    {u.email || USER_ROLE_LABEL[u.role]}
                  </p>
                </div>
                {u.unreadCount > 0 && (
                  <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-primary-600 px-1.5 py-0.5 text-caption font-semibold text-text-inverse tabular">
                    {u.unreadCount > 99 ? "99+" : u.unreadCount}
                  </span>
                )}
              </button>
            ))
          )
        ) : convQuery.isLoading ? (
          <div className="p-3.5 space-y-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <Skeleton className="size-10 rounded-full shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3.5 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : convQuery.isError ? (
          <div className="p-6 text-center space-y-3">
            <p className="text-small text-text-secondary">
              {convQuery.error instanceof ApiError
                ? getErrorMessage(convQuery.error.code, convQuery.error.message)
                : getErrorMessage("INTERNAL_ERROR")}
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void convQuery.refetch()}
            >
              Thử lại
            </Button>
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-8 text-center space-y-2">
            <div className="flex size-10 items-center justify-center rounded-full bg-surface-subtle text-text-tertiary">
              <MessageCircle className="size-5" aria-hidden="true" />
            </div>
            <p className="text-small text-text-secondary">
              {filter === "unread"
                ? "Không có hội thoại hỗ trợ nào chưa đọc"
                : "Chưa có cuộc trò chuyện hỗ trợ nào. Dùng ô tìm kiếm ở trên để nhắn tin cho bất kỳ người dùng nào."}
            </p>
          </div>
        ) : (
          conversations.map((item) => {
            const isUnread = item.unreadCount > 0;
            const activityTime = item.lastMessageAt ?? item.createdAt;
            return (
              <button
                key={item.conversationId}
                type="button"
                onClick={() =>
                  onSelectUser(item.userId, {
                    title: item.userName || `USR-${item.userId}`,
                    avatarUrl: item.userAvatarUrl ?? null,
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
                  src={item.userAvatarUrl}
                  name={item.userName}
                  fallback="ND"
                  size="md"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        className={cn(
                          "truncate text-small text-text",
                          isUnread ? "font-semibold" : "font-medium"
                        )}
                      >
                        {item.userName || `USR-${item.userId}`}
                      </span>
                      {item.userStatus === UserStatus.BANNED && (
                        <StatusBadge statusType="user" value={UserStatus.BANNED} />
                      )}
                    </div>
                    <time
                      dateTime={activityTime}
                      className="shrink-0 text-caption text-text-tertiary tabular"
                    >
                      {formatDateTime(activityTime, "DD/MM HH:mm")}
                    </time>
                  </div>

                  <p className="truncate text-caption text-text-tertiary">
                    #{item.userId} · {item.userEmail || "Người dùng"}
                  </p>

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
