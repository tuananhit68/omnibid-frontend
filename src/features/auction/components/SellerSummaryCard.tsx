"use client";

import Link from "next/link";
import { ArrowRight, Heart, Star, Store } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { getButtonClassName } from "@/components/ui/Button";
import { SellerTierBadge } from "@/features/shop/components/SellerTierBadge";
import { WatchlistButton } from "@/features/watchlist";
import type { AuctionDetail } from "../types";

export interface SellerSummaryCardProps {
  auction: AuctionDetail;
}

export function SellerSummaryCard({ auction }: SellerSummaryCardProps) {
  const shopDisplayName = auction.shopName || auction.seller.fullName;
  const shopHref = `/shops/${encodeURIComponent(
    auction.shopSlug || String(auction.seller.id)
  )}`;
  const ratingCount = auction.sellerRatingCount ?? 0;
  const ratingAvg = auction.sellerRatingAvg ?? 0;
  const watchCount = auction.watchCount ?? 0;

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
            <Store className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <span className="label block">Cửa hàng người bán</span>
            <Link
              href={shopHref}
              className="block truncate text-h4 text-text hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 rounded-xs"
            >
              {shopDisplayName}
            </Link>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <SellerTierBadge tier={auction.sellerTier} size="sm" />
              {ratingCount > 0 ? (
                <span className="inline-flex items-center gap-1 text-caption font-medium text-text tabular">
                  <Star
                    className="size-3.5 text-warning fill-warning shrink-0"
                    aria-hidden="true"
                  />
                  <span>{ratingAvg.toFixed(1)}</span>
                  <span className="text-text-tertiary">({ratingCount})</span>
                </span>
              ) : (
                <span className="text-caption text-text-tertiary">
                  Chưa có đánh giá
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-subtle px-3.5 py-2.5 text-caption text-text-secondary">
        <span className="inline-flex items-center gap-1.5 tabular">
          <Heart className="size-3.5 text-danger shrink-0" aria-hidden="true" />
          <span>
            <strong className="text-text">{watchCount}</strong> người đang theo dõi
          </span>
        </span>
        {auction.sellerWeightedScore !== undefined && ratingCount > 0 && (
          <span className="tabular text-text-tertiary">
            Điểm uy tín: <strong className="text-text">{auction.sellerWeightedScore.toFixed(2)}</strong>
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <WatchlistButton
          auctionId={auction.id}
          status={auction.status}
          isWatching={auction.isWatching}
          watchCount={watchCount}
          isSeller={auction.viewerIsSeller}
          variant="button"
          className="flex-1"
        />
        <Link
          href={shopHref}
          className={getButtonClassName({
            variant: "secondary",
            size: "md",
            className: "flex-1 min-h-11 md:min-h-10",
          })}
        >
          <span>Xem cửa hàng</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}
