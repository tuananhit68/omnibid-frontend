"use client";

import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import { AuctionStatus } from "@/types/enums";

export interface PricePanelProps {
  status: AuctionStatus;
  currentPrice: number;
  startPrice: number;
  minNextBid: number;
  bidIncrement: number;
  bidCount: number;
  highestBidderName: string | null;
  flash?: boolean;
}

export function PricePanel({
  status,
  currentPrice,
  startPrice,
  minNextBid,
  bidIncrement,
  bidCount,
  highestBidderName,
  flash = false,
}: PricePanelProps) {
  const isScheduled = status === AuctionStatus.SCHEDULED;
  const priceHeading = isScheduled
    ? "Giá khởi điểm"
    : status === AuctionStatus.ENDED
      ? "Giá chốt cuối"
      : "Giá hiện tại";

  return (
    <div className="space-y-3">
      <div className="space-y-0.5">
        <span className="label block">{priceHeading}</span>
        <p
          aria-live="polite"
          aria-atomic="true"
          className={cn(
            "text-h1 sm:text-price-xl font-bold text-primary-700 tabular rounded-md px-1.5 py-0.5 -mx-1.5 transition-all duration-300",
            flash && "price-flash ring-2 ring-primary-300 bg-primary-50 animate-pulse"
          )}
        >
          {formatMoney(isScheduled ? startPrice : currentPrice)}
        </p>
      </div>

      {/* Lưới số liệu */}
      <div className="grid grid-cols-2 gap-2">
        <div className="col-span-2 rounded-lg bg-primary-50 px-3 py-2">
          <span className="label block text-primary-700">
            Mức tối thiểu tiếp theo
          </span>
          <span className="text-h4 font-bold text-primary-700 tabular">
            {formatMoney(minNextBid)}
          </span>
        </div>

        <div className="rounded-lg bg-surface-subtle px-3 py-2">
          <span className="label block">Giá khởi điểm</span>
          <span className="text-caption sm:text-small font-semibold text-text tabular whitespace-nowrap">
            {formatMoney(startPrice)}
          </span>
        </div>

        <div className="rounded-lg bg-surface-subtle px-3 py-2">
          <span className="label block">Bước giá</span>
          <span className="text-caption sm:text-small font-semibold text-text tabular whitespace-nowrap">
            {formatMoney(bidIncrement)}
          </span>
        </div>

        <div className="rounded-lg bg-surface-subtle px-3 py-2">
          <span className="label block">Số lượt đặt</span>
          <span className="text-small font-semibold text-text tabular">
            {bidCount} lượt
          </span>
        </div>

        <div className="rounded-lg bg-surface-subtle px-3 py-2">
          <span className="label block">Người dẫn đầu</span>
          <span className="text-small font-semibold text-text truncate block">
            {highestBidderName ?? "Chưa có"}
          </span>
        </div>
      </div>
    </div>
  );
}
