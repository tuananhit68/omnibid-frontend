"use client";

import { Bot, Clock, User } from "lucide-react";
import type { PriceHistoryPoint } from "@/lib/api/contract";
import { formatDateTime, formatMoney } from "@/lib/format";

export interface PriceHistoryTooltipProps {
  point: PriceHistoryPoint | null;
}

export function PriceHistoryTooltip({ point }: PriceHistoryTooltipProps) {
  if (!point) {
    return (
      <div className="rounded-lg border border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-caption text-text-tertiary">
        Di chuột hoặc chạm vào một điểm trên biểu đồ để xem chi tiết lượt đặt giá.
      </div>
    );
  }

  const isStart = point.seq === 0;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-lg border border-border-brand bg-surface-subtle px-3.5 py-2.5 text-caption"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded-sm bg-primary-50 px-2 py-0.5 font-semibold text-primary-700 tabular">
          {isStart ? "Giá khởi điểm (#0)" : `Lượt #${point.seq}`}
        </span>
        <span className="text-small font-bold text-primary-700 tabular">
          {formatMoney(point.amount)}
        </span>
        {!isStart && point.delta > 0 && (
          <span className="font-medium text-success-strong tabular">
            +{formatMoney(point.delta)}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 text-text-secondary">
        {!isStart && (
          <span className="inline-flex items-center gap-1 font-medium">
            {point.isAuto ? (
              <>
                <Bot
                  className="size-3.5 text-warning shrink-0"
                  aria-hidden="true"
                />
                <span className="text-warning-strong">Tự động</span>
              </>
            ) : (
              <>
                <User
                  className="size-3.5 text-primary-600 shrink-0"
                  aria-hidden="true"
                />
                <span className="text-primary-600">Thủ công</span>
              </>
            )}
          </span>
        )}

        {point.maskedBidder && (
          <span className="font-medium text-text">{point.maskedBidder}</span>
        )}

        <span className="inline-flex items-center gap-1 text-text-tertiary tabular">
          <Clock className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{formatDateTime(point.createdAt, "DD/MM/YYYY HH:mm:ss")}</span>
        </span>
      </div>
    </div>
  );
}
