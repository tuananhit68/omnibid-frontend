"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ExternalLink, Headphones, Minus, X } from "lucide-react";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import type {
  AdminSupportConversationItem,
  OrderChatMessage,
} from "@/lib/api/contract";
import { ApiError } from "@/lib/api/types";
import { useSession } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/errors";
import { UserStatus } from "@/types/enums";
import { useChatDock } from "../ChatDockContext";
import { useSupportThread } from "../support-hooks";
import { ChatAvatar } from "./ChatAvatar";
import {
  OrderChatComposer,
  type ChatComposerSendPayload,
} from "./OrderChatComposer";
import { OrderChatMessageList } from "./OrderChatMessageList";

const EXIT_ANIMATION_MS = 140;

export interface SupportMiniChatWindowProps {
  userId: number;
  conversation?: AdminSupportConversationItem;
  isMobileSheet?: boolean;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
}

export function SupportMiniChatWindow({
  userId,
  conversation,
  isMobileSheet = false,
  onFocus,
  onMinimize,
  onClose,
}: SupportMiniChatWindowProps) {
  const { isAdmin } = useSession();
  const { setThreadMeta } = useChatDock();
  const [sendError, setSendError] = useState<string | null>(null);
  const [forceScrollSeq, setForceScrollSeq] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  const triggerAnimatedExit = (callback: () => void) => {
    if (isExiting) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      callback();
      return;
    }
    setIsExiting(true);
    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null;
      callback();
    }, EXIT_ANIMATION_MS);
  };

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    currentUserId,
    loadingOlder,
    loadOlder,
    markRead,
    sendMutation,
  } = useSupportThread(userId, isAdmin);

  // Chuyển SupportChatMessage sang shape OrderChatMessage để tái sử dụng trọn bộ gom nhóm + animation
  const adaptedMessages = useMemo<OrderChatMessage[]>(() => {
    if (!data?.messages) return [];
    return data.messages.map((m) => ({
      id: m.id,
      orderId: m.conversationId,
      senderId: isAdmin
        ? m.senderRole === "ADMIN"
          ? (currentUserId ?? m.senderId)
          : m.senderId
        : m.senderRole === "USER"
          ? (currentUserId ?? m.senderId)
          : -Math.abs(m.senderId || 1),
      senderName:
        m.senderRole === "ADMIN"
          ? "Quản trị viên OmniBid"
          : (m.senderName ?? data.userName ?? `Người dùng #${userId}`),
      senderRole: m.senderRole === "ADMIN" ? "SELLER" : "BUYER",
      content: m.content,
      attachments: m.attachments ?? [],
      createdAt: m.createdAt,
      readAt: m.readAt ?? null,
    }));
  }, [currentUserId, data, isAdmin, userId]);

  const handleSend = async (
    payload: ChatComposerSendPayload
  ): Promise<boolean> => {
    setSendError(null);
    onFocus();
    try {
      await sendMutation.mutateAsync(payload);
      setForceScrollSeq((n) => n + 1);
      return true;
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? getErrorMessage(err.code, err.message)
          : getErrorMessage("INTERNAL_ERROR");
      setSendError(msg);
      return false;
    }
  };

  const targetName = isAdmin
    ? data?.userName || conversation?.userName || `Người dùng #${userId}`
    : "Quản trị viên OmniBid";
  const targetAvatarUrl = isAdmin
    ? (data?.userAvatarUrl ?? conversation?.userAvatarUrl ?? null)
    : null;
  const targetStatus = data?.userStatus ?? conversation?.userStatus;
  const isBannedUser = isAdmin && targetStatus === UserStatus.BANNED;

  useEffect(() => {
    if (!isAdmin || !data) return;
    setThreadMeta(`support:${userId}`, {
      title: targetName,
      avatarUrl: targetAvatarUrl,
    });
  }, [data, isAdmin, setThreadMeta, targetAvatarUrl, targetName, userId]);

  return (
    <section
      aria-label={
        isAdmin
          ? `Trò chuyện hỗ trợ với ${targetName}`
          : "Trò chuyện hỗ trợ với Quản trị viên OmniBid"
      }
      onMouseDown={onFocus}
      className={cn(
        "flex flex-col min-h-0 overflow-hidden border border-b-0 border-border bg-surface shadow-lg motion-reduce:animate-none",
        isExiting ? "chat-window-exit" : "chat-window-enter",
        isMobileSheet
          ? "w-full rounded-t-2xl chat-window-mobile"
          : "rounded-t-xl chat-window-desktop"
      )}
    >
      {/* Header 2 dòng */}
      <div className="shrink-0 border-b border-border bg-surface px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            {isAdmin ? (
              <ChatAvatar
                src={targetAvatarUrl}
                name={targetName}
                fallback="ND"
                size="sm"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700"
              >
                <Headphones className="size-4" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h3
                title={targetName}
                className="truncate text-small font-semibold leading-tight text-text"
              >
                {targetName}
              </h3>
              <div className="mt-0.5 flex items-center gap-1.5 text-caption leading-tight text-text-tertiary">
                {isAdmin ? (
                  <>
                    <span className="tabular">USR-{userId}</span>
                    <span>·</span>
                    {isBannedUser ? (
                      <span className="font-medium text-danger-strong">
                        Đang bị khóa
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-success-strong">
                        <span
                          aria-hidden="true"
                          className="size-1.5 rounded-full bg-success-strong"
                        />
                        <span>Hoạt động</span>
                      </span>
                    )}
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 font-medium text-success-strong">
                    <span
                      aria-hidden="true"
                      className="size-1.5 rounded-full bg-success-strong"
                    />
                    <span>Hỗ trợ trực tuyến</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            {isAdmin && (
              <Link
                href={`/admin/users/${userId}`}
                onClick={(e) => e.stopPropagation()}
                aria-label={`Mở hồ sơ người dùng #${userId}`}
                title="Mở hồ sơ người dùng"
                className="inline-flex size-8 items-center justify-center rounded-md text-text-secondary transition-colors motion-reduce:transition-none hover:bg-surface-subtle hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-focus"
              >
                <ExternalLink className="size-4" aria-hidden="true" />
              </Link>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerAnimatedExit(onMinimize);
              }}
              aria-label={`Thu nhỏ trò chuyện ${targetName}`}
              title="Thu nhỏ"
              className="inline-flex size-8 items-center justify-center rounded-md text-text-secondary transition-colors motion-reduce:transition-none hover:bg-surface-subtle hover:text-text focus-visible:outline-2 focus-visible:outline-focus"
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerAnimatedExit(onClose);
              }}
              aria-label={`Đóng trò chuyện ${targetName}`}
              title="Đóng"
              className="inline-flex size-8 items-center justify-center rounded-md text-text-secondary transition-colors motion-reduce:transition-none hover:bg-danger-bg hover:text-danger focus-visible:outline-2 focus-visible:outline-focus"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Thân hội thoại */}
      {isLoading ? (
        <div className="flex-1 min-h-0 p-3.5 space-y-3">
          <Skeleton className="h-12 w-3/4 rounded-xl" />
          <Skeleton className="h-12 w-2/3 ml-auto rounded-xl" />
          <Skeleton className="h-12 w-3/4 rounded-xl" />
        </div>
      ) : isError || !data ? (
        <div className="flex-1 min-h-0 overflow-y-auto p-3">
          <ErrorState
            title="Không tải được tin nhắn hỗ trợ"
            message={
              error instanceof ApiError
                ? getErrorMessage(error.code, error.message)
                : getErrorMessage("INTERNAL_ERROR")
            }
            onRetry={() => void refetch()}
          />
        </div>
      ) : (
        <>
          <OrderChatMessageList
            messages={adaptedMessages}
            mode="participant"
            currentUserId={currentUserId}
            hasMore={data.hasMore}
            loadingOlder={loadingOlder}
            onLoadOlder={() => void loadOlder()}
            forceScrollSeq={forceScrollSeq}
            className="flex-1 min-h-0 max-h-none px-3 py-3"
          />

          <OrderChatComposer
            compact
            attachmentTarget={{ scope: "SUPPORT", targetId: userId }}
            sending={sendMutation.isPending}
            errorMessage={sendError}
            onSend={handleSend}
            onClearError={() => setSendError(null)}
            onInteract={() => {
              onFocus();
              markRead();
            }}
          />
        </>
      )}
    </section>
  );
}
