"use client";

import Link from "next/link";
import { Award, ExternalLink, FolderKanban, Star, Store } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { SellerTierBadge } from "@/features/shop/components/SellerTierBadge";
import type {
  AdminDashboardTopCategory,
  AdminDashboardTopShop,
} from "@/lib/api/contract";
import { formatMoney, formatNumber } from "@/lib/format";

export interface AdminTopRankingsProps {
  topCategories: AdminDashboardTopCategory[];
  topShops: AdminDashboardTopShop[];
}

export function AdminTopRankings({
  topCategories,
  topShops,
}: AdminTopRankingsProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Top 5 danh mục theo GMV */}
      <Card className="p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
          <div className="flex items-center gap-2">
            <FolderKanban
              className="size-4.5 text-primary-600"
              aria-hidden="true"
            />
            <h2 className="text-h3 text-text">Top 5 danh mục theo GMV</h2>
          </div>
          <Link
            href="/admin/categories"
            className="text-caption font-medium text-text-link hover:underline"
          >
            Xem danh mục
          </Link>
        </div>

        {topCategories.length === 0 ? (
          <div className="p-6 text-center text-small text-text-tertiary">
            Chưa có danh mục phát sinh GMV trong khoảng thời gian đã chọn.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-small">
              <thead>
                <tr className="border-b border-border-subtle bg-surface-subtle/60 text-caption font-medium text-text-tertiary">
                  <th scope="col" className="px-4 py-2.5">
                    Danh mục
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Phiên
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Đơn
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    GMV
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {topCategories.slice(0, 5).map((cat, idx) => (
                  <tr key={cat.categoryId} className="hover:bg-surface-subtle/40">
                    <td className="px-4 py-3 font-medium text-text">
                      <span className="mr-2 inline-flex size-5 items-center justify-center rounded-full bg-surface-muted text-caption font-semibold text-text-secondary tabular">
                        {idx + 1}
                      </span>
                      {cat.categoryName}
                    </td>
                    <td className="px-3 py-3 text-right text-text-secondary tabular">
                      {formatNumber(cat.auctionCount)}
                    </td>
                    <td className="px-3 py-3 text-right text-text-secondary tabular">
                      {formatNumber(cat.completedOrderCount)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-primary-700 tabular whitespace-nowrap">
                      {formatMoney(cat.gmv)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Top 5 cửa hàng nổi bật */}
      <Card className="p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
          <div className="flex items-center gap-2">
            <Award className="size-4.5 text-warning" aria-hidden="true" />
            <h2 className="text-h3 text-text">Top 5 cửa hàng nổi bật</h2>
          </div>
          <Link
            href="/admin/shops"
            className="text-caption font-medium text-text-link hover:underline"
          >
            Quản lý shop
          </Link>
        </div>

        {topShops.length === 0 ? (
          <div className="p-6 text-center text-small text-text-tertiary">
            Chưa có cửa hàng nổi bật nào để xếp hạng.
          </div>
        ) : (
          <div className="divide-y divide-border-subtle">
            {topShops.slice(0, 5).map((shop, idx) => (
              <div
                key={shop.shopId}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-surface-subtle/40"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-surface-muted text-caption font-semibold text-text-secondary tabular">
                      {idx + 1}
                    </span>
                    <Link
                      href={`/shops/${shop.slug}`}
                      className="inline-flex items-center gap-1 font-semibold text-text hover:text-primary-600 hover:underline truncate"
                    >
                      <Store className="size-3.5 shrink-0 text-text-tertiary" aria-hidden="true" />
                      <span className="truncate">{shop.shopName}</span>
                      <ExternalLink className="size-3 shrink-0 text-text-tertiary" aria-hidden="true" />
                    </Link>
                    <SellerTierBadge tier={shop.sellerTier} size="sm" />
                  </div>
                  <p className="pl-7 text-caption text-text-tertiary tabular">
                    {formatNumber(shop.completedOrdersCount)} đơn hoàn tất · Điểm trọng số{" "}
                    <strong className="text-text-secondary">
                      {shop.weightedScore.toFixed(2)}
                    </strong>
                  </p>
                </div>

                <div className="text-right tabular">
                  <span className="inline-flex items-center gap-1 text-small font-semibold text-text">
                    <Star
                      className="size-3.5 text-warning fill-warning"
                      aria-hidden="true"
                    />
                    <span>
                      {shop.ratingCount > 0 ? shop.ratingAvg.toFixed(1) : "—"}
                    </span>
                  </span>
                  <p className="text-caption text-text-tertiary">
                    {formatNumber(shop.ratingCount)} đánh giá
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
