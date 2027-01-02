"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ExternalLink, Lock, Minus, X } from "lucide-react";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import type { ChatConversationItem } from "@/lib/api/contract";
import { ApiError } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/errors";
import { useChatDock } from "../ChatDockContext";
import { useOrderChat, useSendOrderChatMessage } from "../hooks";
import {
  getClosedChatLine,
  getClosedChatReasonSuffix,
  isOrderStatusClosedForChat,
  resolveOrderChatViewState,
} from "../utils";
import { ChatAvatar } from "./ChatAvatar";
import {
  OrderChatComposer,
  type ChatComposerSendPayload,
} from "./OrderChatComposer";
import { OrderChatMessageList } from "./OrderChatMessageList";

const EXIT_ANIMATION_MS = 140;

export interface MiniChatWindowProps {
  orderId: number;
  conversation?: ChatConversationItem;
  isMobileSheet?: boolean;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
}

export function MiniChatWindow({
  orderId,
  conversation,
  isMobileSheet = false,
  onFocus,
  onMinimize,
  onClose,
}: MiniChatWindowProps) {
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
  } = useOrderChat(orderId, "participant");

  const sendMutation = useSendOrderChatMessage(orderId);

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

  const viewerIsBuyer =
    data && currentUserId !== null
      ? data.buyerId === currentUserId
      : conversation?.counterpartyRole === "SELLER";
  const counterpartyName = data
    ? (viewerIsBuyer ? data.sellerName : data.buyerName) ||
      conversation?.counterpartyName ||
      (viewerIsBuyer ? "Người bán" : "Người mua")
    : conversation?.counterpartyName || `Đơn #${orderId}`;
  const counterpartyAvatarUrl = data
    ? (viewerIsBuyer ? data.sellerAvatarUrl : data.buyerAvatarUrl) ??
      conversation?.counterpartyAvatarUrl ??
      null
    : (conversation?.counterpartyAvatarUrl ?? null);
  const roleLabel = viewerIsBuyer ? "Người bán" : "Người mua";

  useEffect(() => {
    if (!data) return;
    setThreadMeta(`order:${orderId}`, {
      title: counterpartyName,
      avatarUrl: counterpartyAvatarUrl,
    });
  }, [counterpartyAvatarUrl, counterpartyName, data, orderId, setThreadMeta]);

  const effectiveStatus = data?.orderStatus ?? conversation?.orderStatus;
  const effectiveIsOpen = data
    ? data.isOpen && !isOrderStatusClosedForChat(data.orderStatus)
    : (conversation?.isOpen ?? true);
  const messageCount = data
    ? Math.max(data.totalCount, data.messages.length)
    : 0;
  const viewState = data
    ? resolveOrderChatViewState(effectiveIsOpen, messageCount, "participant")
    : "open_participant";

  return (
    <section
      aria-label={`Trò chuyện đơn hàng #${orderId}`}
      onMouseDown={onFocus}
      className={cn(
        "flex flex-col min-h-0 overflow-hidden border border-b-0 border-border bg-surface shadow-lg motion-reduce:animate-none",
        isExiting ? "chat-window-exit" : "chat-window-enter",
        isMobileSheet
          ? "w-full rounded-t-2xl chat-window-mobile"
          : "rounded-t-xl chat-window-desktop"
      )}
    >
      {/* Header 2 dòng sạch */}
      <div className="shrink-0 border-b border-border bg-surface px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <ChatAvatar
              src={counterpartyAvatarUrl}
              name={counterpartyName}
              fallback="ĐH"
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <h3
                title={counterpartyName}
                className="truncate text-small font-semibold leading-tight text-text"
              >
                {counterpartyName}
              </h3>
              <div className="mt-0.5 flex items-center gap-1.5 text-caption leading-tight text-text-tertiary">
                <span className="truncate tabular">
                  Đơn #{orderId} · {roleLabel}
                </span>
                <span>·</span>
                {effectiveIsOpen ? (
                  <span className="inline-flex shrink-0 items-center gap-1 font-medium text-success-strong">
                    <span
                      aria-hidden="true"
                      className="size-1.5 rounded-full bg-success-strong"
                    />
                    <span>Đang mở</span>
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-0.5 text-neutral">
                    <Lock className="size-2.5" aria-hidden="true" />
                    <span>Đã đóng</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <Link
              href={`/orders/${orderId}`}
              onClick={(e) => e.stopPropagation()}
              aria-label={`Mở trang đơn hàng #${orderId}`}
              title="Mở trang đơn hàng"
              className="inline-flex size-8 items-center justify-center rounded-md text-text-secondary transition-colors motion-reduce:transition-none hover:bg-surface-subtle hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-focus"
            >
              <ExternalLink className="size-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerAnimatedExit(onMinimize);
              }}
              aria-label={`Thu nhỏ trò chuyện đơn #${orderId}`}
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
              aria-label={`Đóng trò chuyện đơn #${orderId}`}
              title="Đóng"
              className="inline-flex size-8 items-center justify-center rounded-md text-text-secondary transition-colors motion-reduce:transition-none hover:bg-danger-bg hover:text-danger focus-visible:outline-2 focus-visible:outline-focus"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Thân mini-chat */}
      {isLoading ? (
        <div className="flex-1 min-h-0 p-3.5 space-y-3">
          <Skeleton className="h-12 w-3/4 rounded-xl" />
          <Skeleton className="h-12 w-2/3 ml-auto rounded-xl" />
          <Skeleton className="h-12 w-3/4 rounded-xl" />
        </div>
      ) : isError || !data ? (
        <div className="flex-1 min-h-0 overflow-y-auto p-3">
          <ErrorState
            title="Không tải được tin nhắn"
            message={
              error instanceof ApiError
                ? getErrorMessage(error.code, error.message)
                : getErrorMessage("INTERNAL_ERROR")
            }
            onRetry={() => void refetch()}
          />
        </div>
      ) : viewState === "closed_empty" && effectiveStatus ? (
        <div className="flex flex-1 min-h-0 items-center justify-center p-4">
          <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-small text-text-secondary">
            <Lock
              className="size-4 shrink-0 text-text-tertiary"
              aria-hidden="true"
            />
            <span>{getClosedChatLine(effectiveStatus)}</span>
          </div>
        </div>
      ) : (
        <>
          {viewState === "closed_readonly" && effectiveStatus && (
            <div className="shrink-0 flex items-center gap-1.5 border-b border-border-subtle bg-surface-subtle px-3 py-2 text-caption text-text-secondary">
              <Lock
                className="size-3.5 shrink-0 text-text-tertiary"
                aria-hidden="true"
              />
              <span className="truncate">
                Phòng chat đã đóng — chỉ xem lại lịch sử (
                {getClosedChatReasonSuffix(effectiveStatus)}).
              </span>
            </div>
          )}

          <OrderChatMessageList
            messages={data.messages}
            mode="participant"
            currentUserId={currentUserId}
            hasMore={data.hasMore}
            loadingOlder={loadingOlder}
            onLoadOlder={() => void loadOlder()}
            forceScrollSeq={forceScrollSeq}
            className="flex-1 min-h-0 max-h-none px-3 py-3"
          />

          {viewState === "open_participant" && (
            <OrderChatComposer
              compact
              attachmentTarget={{ scope: "ORDER", targetId: orderId }}
              sending={sendMutation.isPending}
              errorMessage={sendError}
              onSend={handleSend}
              onClearError={() => setSendError(null)}
              onInteract={() => {
                onFocus();
                markRead();
              }}
            />
          )}
        </>
      )}
    </section>
  );
}
