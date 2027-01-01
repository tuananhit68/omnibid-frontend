"use client";

import Link from "next/link";
import { CheckCircle2, Gavel, Star, Store } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { SafeImage } from "@/components/ui/SafeImage";
import { getButtonClassName } from "@/components/ui/Button";
import type { ShopSummary } from "../types";
import { SellerTierBadge } from "./SellerTierBadge";

export interface ShopCardProps {
  shop: ShopSummary;
}

export function ShopCard({ shop }: ShopCardProps) {
  const shopHref = `/shops/${encodeURIComponent(shop.slug || String(shop.id))}`;

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-border-brand bg-surface transition-colors hover:border-border-strong">
      <Link
        href={shopHref}
        tabIndex={-1}
        aria-hidden="true"
        className="relative block h-28 w-full overflow-hidden bg-surface-subtle border-b border-border-subtle"
      >
        {shop.bannerUrl ? (
          <SafeImage
            src={shop.bannerUrl}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-primary-50/70 text-primary-600/40">
            <Store className="size-10" aria-hidden="true" />
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <Avatar
            src={shop.ownerAvatarUrl}
            name={shop.shopName}
            size="lg"
            className="shrink-0"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <Link
              href={shopHref}
              className="block truncate text-h4 text-text hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 rounded-xs"
            >
              {shop.shopName}
            </Link>
            <SellerTierBadge tier={shop.sellerTier} size="sm" />
          </div>
        </div>

        {shop.description && (
          <p className="text-small text-text-secondary line-clamp-2">
            {shop.description}
          </p>
        )}

        <div className="mt-auto space-y-3 border-t border-border-subtle pt-3">
          <div className="grid grid-cols-3 gap-2 text-caption">
            <div className="rounded-lg bg-surface-subtle px-2.5 py-2">
              <span className="text-text-tertiary block">Đánh giá</span>
              <span className="mt-0.5 inline-flex items-center gap-1 font-semibold text-text tabular">
                <Star
                  className="size-3.5 text-warning fill-warning shrink-0"
                  aria-hidden="true"
                />
                {shop.ratingCount > 0 ? (
                  <>
                    <span>{shop.ratingAvg.toFixed(1)}</span>
                    <span className="font-normal text-text-tertiary">
                      ({shop.ratingCount})
                    </span>
                  </>
                ) : (
                  <span className="font-normal text-text-tertiary">Chưa có</span>
                )}
              </span>
            </div>

            <div className="rounded-lg bg-surface-subtle px-2.5 py-2">
              <span className="text-text-tertiary block">Hoàn tất</span>
              <span className="mt-0.5 inline-flex items-center gap-1 font-semibold text-text tabular">
                <CheckCircle2
                  className="size-3.5 text-success-strong shrink-0"
                  aria-hidden="true"
                />
                <span>{shop.completedOrdersCount} đơn</span>
              </span>
            </div>

            <div className="rounded-lg bg-surface-subtle px-2.5 py-2">
              <span className="text-text-tertiary block">Đang mở</span>
              <span className="mt-0.5 inline-flex items-center gap-1 font-semibold text-primary-700 tabular">
                <Gavel className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{shop.activeAuctionCount} phiên</span>
              </span>
            </div>
          </div>

          <Link
            href={shopHref}
            className={getButtonClassName({
              variant: "secondary",
              size: "md",
              className: "w-full min-h-11 md:min-h-10",
            })}
          >
            Xem cửa hàng
          </Link>
        </div>
      </div>
    </article>
  );
}
