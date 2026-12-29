"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SafeImage } from "@/components/ui/SafeImage";
import { getButtonClassName } from "@/components/ui/Button";
import { useSharedNowMs } from "@/components/ui/CountdownTimer";
import { formatProductCategoryLabel } from "@/lib/category";
import { calculateCountdown, formatDateTime, formatMoney } from "@/lib/format";
import { AUCTION_STATUS_META, AuctionStatus } from "@/types/enums";
import type { AuctionSummary } from "../types";
import { ReserveBadge } from "./ReserveBadge";

export interface AuctionCardProps {
  auction: AuctionSummary;
  priority?: boolean;
  sizes?: string;
  recommendationLabel?: string | null;
}

function ActiveAuctionMeta({
  endTime,
  bidCount,
}: {
  endTime: string;
  bidCount: number;
}) {
  const nowMs = useSharedNowMs();
  const countdown =
    nowMs > 0 ? calculateCountdown(endTime, 0, nowMs) : null;

  return (
    <>
      {bidCount} lượt ·{" "}
      {!countdown
        ? "Đang tải…"
        : countdown.isZero
          ? "Đang chốt phiên…"
          : `còn ${countdown.formatted}`}
    </>
  );
}

export function AuctionCard({
  auction,
  priority = false,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  recommendationLabel,
}: AuctionCardProps) {
  const isActive = auction.status === AuctionStatus.ACTIVE;
  const isScheduled = auction.status === AuctionStatus.SCHEDULED;

  const priceLabel = isScheduled
    ? "Giá khởi điểm"
    : isActive
      ? "Giá hiện tại"
      : auction.status === AuctionStatus.ENDED
        ? "Giá cuối"
        : "Giá hiện tại";

  const displayPrice = isScheduled ? auction.startPrice : auction.currentPrice;
  const categoryLabel = formatProductCategoryLabel(
    auction.categoryName,
    auction.customCategoryName
  );

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-border-brand bg-surface transition-colors hover:border-border-strong">
      <Link
        href={`/auctions/${auction.id}`}
        tabIndex={-1}
        aria-hidden="true"
        className="relative block aspect-4/3 w-full overflow-hidden bg-surface-subtle"
      >
        <SafeImage
          src={auction.primaryImageUrl}
          alt=""
          fill
          priority={priority}
          sizes={sizes}
          className="size-full object-cover"
        />
        <div className="absolute left-3 top-3">
          <StatusBadge statusType="auction" value={auction.status} />
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span
              title={categoryLabel}
              className="text-caption text-text-tertiary truncate"
            >
              {categoryLabel}
            </span>
            <ReserveBadge status={auction.reserveStatus} compact />
          </div>
          {recommendationLabel?.trim() && (
            <div className="flex">
              <span
                title={recommendationLabel}
                className="inline-flex max-w-full items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-caption font-medium text-primary-700"
              >
                <Sparkles className="size-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{recommendationLabel}</span>
              </span>
            </div>
          )}
          <Link
            href={`/auctions/${auction.id}`}
            className="block min-h-11 md:min-h-0 text-h4 text-text hover:text-primary-600 line-clamp-2 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 rounded-xs"
          >
            {auction.title}
          </Link>
        </div>

        <div className="mt-auto space-y-2.5 border-t border-border-subtle pt-3">
          <div className="space-y-0.5">
            <span className="label block">{priceLabel}</span>
            <p className="text-price-lg text-primary-700 tabular">
              {formatMoney(displayPrice)}
            </p>
          </div>

          <p className="text-caption text-text-secondary tabular">
            {isActive ? (
              <ActiveAuctionMeta
                endTime={auction.endTime}
                bidCount={auction.bidCount}
              />
            ) : isScheduled ? (
              <>Bắt đầu {formatDateTime(auction.startTime, "HH:mm DD/MM")}</>
            ) : (
              <>
                {AUCTION_STATUS_META[auction.status].label} · {auction.bidCount} lượt
              </>
            )}
          </p>

          <Link
            href={`/auctions/${auction.id}`}
            className={getButtonClassName({
              variant: "secondary",
              size: "md",
              className: "w-full min-h-11 md:min-h-10",
            })}
          >
            Xem chi tiết
          </Link>
        </div>
      </div>
    </article>
  );
}
