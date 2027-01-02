"use client";

import { useState } from "react";
import { Eye, Lock, MessageSquare } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { ApiError } from "@/lib/api/types";
import { getErrorMessage } from "@/lib/errors";
import { useOrderChat, useSendOrderChatMessage } from "../hooks";
import type { OrderChatPanelProps } from "../types";
import {
  getClosedChatLine,
  getClosedChatReasonSuffix,
  isOrderStatusClosedForChat,
  resolveOrderChatViewState,
} from "../utils";
import {
  OrderChatComposer,
  type ChatComposerSendPayload,
} from "./OrderChatComposer";
import { OrderChatMessageList } from "./OrderChatMessageList";

export function OrderChatPanel({
  orderId,
  orderStatus,
  mode,
  buyerName,
  sellerName,
  viewerRole,
}: OrderChatPanelProps) {
  const [sendError, setSendError] = useState<string | null>(null);
  const [forceScrollSeq, setForceScrollSeq] = useState(0);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    currentUserId,
    loadingOlder,
    loadOlder,
  } = useOrderChat(orderId, mode);

  const sendMutation = useSendOrderChatMessage(orderId);

  if (isLoading) {
    return (
      <div id="order-chat" className="scroll-mt-24">
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div id="order-chat" className="scroll-mt-24">
        <ErrorState
          title="Không thể tải phòng chat đơn hàng"
          message={
            error instanceof ApiError
              ? getErrorMessage(error.code, error.message)
              : getErrorMessage("INTERNAL_ERROR")
          }
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const effectiveStatus = data.orderStatus ?? orderStatus;
  const effectiveIsOpen =
    data.isOpen && !isOrderStatusClosedForChat(effectiveStatus);
  const messageCount = Math.max(data.totalCount, data.messages.length);
  const viewState = resolveOrderChatViewState(
    effectiveIsOpen,
    messageCount,
    mode
  );

  // QUY TẮC CHỐT CỨNG: Đơn đã đóng & 0 tin nhắn -> hiện đúng 1 dòng gọn gàng
  if (viewState === "closed_empty") {
    return (
      <div
        id="order-chat"
        className="scroll-mt-24 flex items-center gap-2.5 rounded-xl border border-border-subtle bg-surface-subtle px-4 py-3 text-small text-text-secondary"
      >
        <Lock className="size-4 shrink-0 text-text-tertiary" aria-hidden="true" />
        <span>{getClosedChatLine(effectiveStatus)}</span>
      </div>
    );
  }

  const resolvedBuyerName = data.buyerName || buyerName;
  const resolvedSellerName = data.sellerName || sellerName;
  const counterpartyName =
    viewerRole === "BUYER" ? resolvedSellerName : resolvedBuyerName;
  const counterpartyRoleLabel =
    viewerRole === "BUYER" ? "Người bán" : "Người mua";

  const handleSend = async (
    payload: ChatComposerSendPayload
  ): Promise<boolean> => {
    setSendError(null);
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

  return (
    <Card
      id="order-chat"
      className="scroll-mt-24 p-0 md:p-0 overflow-hidden"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
            <MessageSquare className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            {mode === "admin" ? (
              <>
                <h2 className="text-h4 text-text truncate">
                  Tin nhắn giao dịch
                </h2>
                <p className="text-caption text-text-tertiary truncate">
                  {resolvedBuyerName} (Người mua) ↔ {resolvedSellerName} (Người bán)
                </p>
              </>
            ) : (
              <>
                <h2 className="text-h4 text-text truncate">
                  Trao đổi với {counterpartyName}
                </h2>
                <p className="text-caption text-text-tertiary">
                  {counterpartyRoleLabel}
                </p>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mode === "admin" && (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-neutral-bg px-2.5 py-0.5 text-caption font-medium text-neutral">
              <Eye className="size-3.5" aria-hidden="true" />
              <span>Chỉ đọc (Quản trị viên)</span>
            </span>
          )}
          <span
            className={
              effectiveIsOpen
                ? "inline-flex items-center rounded-full border border-success-border bg-success-bg px-2.5 py-0.5 text-caption font-medium text-success-strong"
                : "inline-flex items-center gap-1 rounded-full border border-border bg-neutral-bg px-2.5 py-0.5 text-caption font-medium text-neutral"
            }
          >
            {!effectiveIsOpen && (
              <Lock className="size-3" aria-hidden="true" />
            )}
            <span>{effectiveIsOpen ? "Đang mở" : "Đã đóng"}</span>
          </span>
        </div>
      </div>

      {/* Thanh trạng thái chỉ đọc khi đã đóng & có lịch sử */}
      {viewState === "closed_readonly" && (
        <div className="flex items-center gap-2 border-b border-border-subtle bg-surface-subtle px-4 py-2.5 text-caption text-text-secondary sm:px-5">
          <Lock className="size-3.5 shrink-0 text-text-tertiary" aria-hidden="true" />
          <span>
            Phòng chat đã đóng — chỉ xem lại lịch sử (
            {getClosedChatReasonSuffix(effectiveStatus)}).
          </span>
        </div>
      )}

      {/* Danh sách tin nhắn */}
      <OrderChatMessageList
        messages={data.messages}
        mode={mode}
        currentUserId={currentUserId}
        hasMore={data.hasMore}
        loadingOlder={loadingOlder}
        onLoadOlder={() => void loadOlder()}
        forceScrollSeq={forceScrollSeq}
      />

      {/* Ô nhập liệu — chỉ hiển thị khi phòng đang mở và là người mua/bán */}
      {viewState === "open_participant" && (
        <OrderChatComposer
          attachmentTarget={{ scope: "ORDER", targetId: orderId }}
          sending={sendMutation.isPending}
          errorMessage={sendError}
          onSend={handleSend}
          onClearError={() => setSendError(null)}
        />
      )}
    </Card>
  );
}
