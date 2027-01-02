"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCheck, ChevronUp, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { ChatAttachment } from "@/lib/api/contract";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import type { OrderChatMessage, OrderChatMode } from "../types";
import { buildGroupedChatMessages } from "../utils";
import { ChatImageLightbox } from "./ChatImageLightbox";

export interface OrderChatMessageListProps {
  messages: OrderChatMessage[];
  mode: OrderChatMode;
  currentUserId: number | null;
  hasMore: boolean;
  loadingOlder: boolean;
  onLoadOlder: () => void;
  forceScrollSeq?: number;
  className?: string;
}

function getBubbleRadiusClass(
  isRightAligned: boolean,
  isGroupStart: boolean,
  isGroupEnd: boolean
): string {
  if (isGroupStart && isGroupEnd) return "rounded-2xl";
  if (isRightAligned) {
    if (isGroupStart) return "rounded-2xl rounded-br-sm";
    if (isGroupEnd) return "rounded-2xl rounded-tr-sm";
    return "rounded-2xl rounded-r-sm";
  }
  if (isGroupStart) return "rounded-2xl rounded-bl-sm";
  if (isGroupEnd) return "rounded-2xl rounded-tl-sm";
  return "rounded-2xl rounded-l-sm";
}

export function OrderChatMessageList({
  messages,
  mode,
  currentUserId,
  hasMore,
  loadingOlder,
  onLoadOlder,
  forceScrollSeq = 0,
  className,
}: OrderChatMessageListProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const wasNearBottomRef = useRef(true);
  const prevLengthRef = useRef(0);
  const prevLastIdRef = useRef<number | null>(null);

  const [lightboxAttachment, setLightboxAttachment] =
    useState<ChatAttachment | null>(null);

  // Chỉ animate tin nhắn mới (id lớn hơn mốc tải lần đầu); không animate lịch sử hoặc tin cũ tải thêm
  const [initialMaxId] = useState<number>(() =>
    messages.reduce((max, msg) => Math.max(max, msg.id), 0)
  );

  const grouped = useMemo(() => buildGroupedChatMessages(messages), [messages]);

  const lastReadOwnMessageId = useMemo(() => {
    if (mode !== "participant" || currentUserId === null) return null;
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.senderId === currentUserId && Boolean(m.readAt)) {
        return m.id;
      }
    }
    return null;
  }, [messages, mode, currentUserId]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    wasNearBottomRef.current = distance < 120;
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const lastMsg = messages[messages.length - 1] ?? null;
    const isInitialLoad = prevLengthRef.current === 0 && messages.length > 0;
    const appendedAtEnd =
      lastMsg !== null && lastMsg.id !== prevLastIdRef.current;

    if (isInitialLoad || (appendedAtEnd && wasNearBottomRef.current)) {
      el.scrollTop = el.scrollHeight;
    }

    prevLengthRef.current = messages.length;
    prevLastIdRef.current = lastMsg?.id ?? null;
  }, [messages]);

  useEffect(() => {
    if (forceScrollSeq <= 0) return;
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
      wasNearBottomRef.current = true;
    }
  }, [forceScrollSeq]);

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      aria-live="polite"
      aria-label="Lịch sử tin nhắn đơn hàng"
      className={cn(
        "max-h-96 min-h-48 overflow-y-auto px-4 py-4 bg-bg/50",
        className
      )}
    >
      {hasMore && (
        <div className="flex justify-center pb-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={loadingOlder}
            leftIcon={<ChevronUp className="size-3.5" aria-hidden="true" />}
            onClick={onLoadOlder}
          >
            Tải tin nhắn cũ hơn
          </Button>
        </div>
      )}

      {grouped.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center text-text-tertiary space-y-2">
          <MessageSquare className="size-7 opacity-60" aria-hidden="true" />
          <p className="text-small text-text-secondary">
            Chưa có tin nhắn nào. Hãy trao đổi thông tin giao nhận tại đây.
          </p>
        </div>
      ) : (
        <div>
          {grouped.map((entry, idx) => {
            const { message: msg, isGroupStart, isGroupEnd, showTimeSeparator } =
              entry;
            const isOwn =
              mode === "participant" &&
              currentUserId !== null &&
              msg.senderId === currentUserId;
            const isRightAligned =
              mode === "admin" ? msg.senderRole === "SELLER" : isOwn;
            const roleLabel =
              msg.senderRole === "BUYER" ? "Người mua" : "Người bán";
            const showSeen = lastReadOwnMessageId === msg.id;
            const isNewlyArrived = msg.id > initialMaxId;
            const fullTimestamp = formatDateTime(
              msg.createdAt,
              "DD/MM/YYYY HH:mm"
            );

            return (
              <div
                key={msg.id}
                className={cn(
                  idx === 0 ? "" : isGroupStart ? "mt-3" : "mt-1",
                  isNewlyArrived && "chat-msg-enter motion-reduce:animate-none"
                )}
              >
                {showTimeSeparator && (
                  <div className="my-2.5 flex justify-center">
                    <time
                      dateTime={msg.createdAt}
                      className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-caption text-text-tertiary tabular"
                    >
                      {formatDateTime(msg.createdAt, "DD/MM HH:mm")}
                    </time>
                  </div>
                )}

                <div
                  className={cn(
                    "flex flex-col gap-0.5",
                    isRightAligned ? "items-end" : "items-start"
                  )}
                >
                  {mode === "admin" && isGroupStart && (
                    <div className="mb-0.5 flex items-center gap-1.5 px-1 text-caption text-text-tertiary">
                      <span className="font-medium text-text-secondary">
                        {msg.senderName || roleLabel}
                      </span>
                      <span className="rounded-sm bg-surface-muted px-1.5 py-0.5 text-caption font-medium text-text-secondary">
                        {roleLabel}
                      </span>
                    </div>
                  )}

                  {msg.attachments && msg.attachments.length > 0 && (
                    <div
                      className={cn(
                        msg.attachments.length === 1
                          ? "max-w-56"
                          : "grid max-w-60 grid-cols-2 gap-1.5"
                      )}
                    >
                      {msg.attachments.map((att) => (
                        <button
                          key={att.id}
                          type="button"
                          onClick={() => setLightboxAttachment(att)}
                          title={att.originalFilename || "Xem ảnh phóng to"}
                          aria-label={`Phóng to ảnh ${att.originalFilename || ""}`.trim()}
                          className={cn(
                            "group/img block overflow-hidden rounded-xl border border-border bg-surface-subtle focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
                            msg.attachments.length === 1
                              ? "max-h-56 w-full"
                              : "aspect-square w-full"
                          )}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={att.url}
                            alt={att.originalFilename || "Ảnh trong tin nhắn"}
                            loading="lazy"
                            className={cn(
                              "block w-full transition-transform duration-150 motion-reduce:transition-none group-hover/img:scale-105",
                              msg.attachments.length === 1
                                ? "max-h-56 object-cover"
                                : "size-full object-cover"
                            )}
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  {msg.content.trim().length > 0 && (
                    <div
                      title={fullTimestamp}
                      className={cn(
                        "max-w-5/6 sm:max-w-3/4 px-3.5 py-2 text-small whitespace-pre-wrap break-words",
                        getBubbleRadiusClass(
                          isRightAligned,
                          isGroupStart,
                          isGroupEnd
                        ),
                        mode === "admin"
                          ? msg.senderRole === "SELLER"
                            ? "bg-primary-50 text-text border border-border-brand"
                            : "bg-surface text-text border border-border"
                          : isOwn
                            ? "bg-primary-600 text-text-inverse"
                            : "bg-surface text-text border border-border"
                      )}
                    >
                      {msg.content}
                    </div>
                  )}

                  {(isGroupEnd || showSeen) && (
                    <div className="flex items-center gap-1.5 px-1 pt-0.5 text-caption text-text-tertiary tabular">
                      {isGroupEnd && (
                        <time dateTime={msg.createdAt} title={fullTimestamp}>
                          {formatDateTime(msg.createdAt, "DD/MM HH:mm")}
                        </time>
                      )}
                      {showSeen && (
                        <span className="inline-flex items-center gap-0.5 font-medium text-primary-600">
                          <CheckCheck
                            className="size-3.5"
                            aria-hidden="true"
                          />
                          <span>Đã xem</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ChatImageLightbox
        attachment={lightboxAttachment}
        onClose={() => setLightboxAttachment(null)}
      />
    </div>
  );
}
