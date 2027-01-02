"use client";

import Link from "next/link";
import { EyeOff, Star, Store } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { ReportTargetSummary } from "@/lib/api/contract";
import { formatDisplayCode, formatNumber } from "@/lib/format";
import { REVIEW_ROLE_LABEL, USER_ROLE_LABEL } from "@/types/enums";

export interface ReportTargetCards4cProps {
  targets: ReportTargetSummary;
}

export function ReportTargetCards4c({ targets }: ReportTargetCards4cProps) {
  return (
    <div className="space-y-3">
      <h3 className="text-label font-medium text-text-tertiary">
        Đối tượng bị báo cáo
      </h3>

      {targets.product && (
        <div className="rounded-lg border border-border-brand bg-surface-subtle/50 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-caption font-semibold text-text-tertiary tabular">
                Sản phẩm {formatDisplayCode("PRD", targets.product.id)}
              </span>
              <StatusBadge statusType="product" value={targets.product.status} />
            </div>
            <Link
              href={`/admin/products/${targets.product.id}`}
              className="text-caption font-medium text-text-link hover:underline"
            >
              Mở trang sản phẩm
            </Link>
          </div>
          <p className="text-small font-medium text-text">
            {targets.product.title}
          </p>
          {targets.product.activeAuction && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-2 text-caption">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-text-secondary">
                  Phiên đang mở:{" "}
                  <strong className="font-semibold text-text tabular">
                    {formatDisplayCode("AUC", targets.product.activeAuction.id)}
                  </strong>
                </span>
                <StatusBadge
                  statusType="auction"
                  value={targets.product.activeAuction.status}
                />
                <span className="text-text-tertiary tabular">
                  {formatNumber(targets.product.activeAuction.bidCount)} lượt đặt giá
                </span>
              </div>
              <Link
                href={`/admin/auctions/${targets.product.activeAuction.id}`}
                className="font-medium text-text-link hover:underline"
              >
                Xem phiên
              </Link>
            </div>
          )}
        </div>
      )}

      {targets.user && (
        <div className="rounded-lg border border-border-brand bg-surface-subtle/50 p-3.5 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-caption font-semibold text-text-tertiary tabular">
                Người dùng {formatDisplayCode("USR", targets.user.id)}
              </span>
              <StatusBadge statusType="user" value={targets.user.status} />
            </div>
            <Link
              href={`/admin/users?keyword=${encodeURIComponent(targets.user.email)}`}
              className="text-caption font-medium text-text-link hover:underline"
            >
              Mở trang người dùng
            </Link>
          </div>
          <p className="text-small font-medium text-text">
            {targets.user.fullName}{" "}
            <span className="font-normal text-text-secondary">
              ({USER_ROLE_LABEL[targets.user.role]})
            </span>
          </p>
          <p className="text-caption text-text-secondary">{targets.user.email}</p>
        </div>
      )}

      {targets.order && (
        <div className="rounded-lg border border-border-brand bg-surface-subtle/50 p-3.5 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-caption font-semibold text-text-tertiary tabular">
                Đơn hàng {formatDisplayCode("ORD", targets.order.id)}
              </span>
              <StatusBadge statusType="order" value={targets.order.status} />
            </div>
            <Link
              href={`/admin/orders/${targets.order.id}`}
              className="text-caption font-medium text-text-link hover:underline"
            >
              Mở trang đơn hàng
            </Link>
          </div>
          <p className="text-caption text-text-secondary tabular">
            Người mua: {formatDisplayCode("USR", targets.order.buyerId)} · Người bán:{" "}
            {formatDisplayCode("USR", targets.order.sellerId)} · Phiên:{" "}
            {formatDisplayCode("AUC", targets.order.auctionId)}
          </p>
        </div>
      )}

      {targets.shop && (
        <div className="rounded-lg border border-border-brand bg-surface-subtle/50 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-caption font-semibold text-text-tertiary tabular">
                <Store className="size-3.5" aria-hidden="true" />
                <span>Cửa hàng #{targets.shop.id}</span>
              </span>
              <span
                className={
                  targets.shop.isActive
                    ? "inline-flex items-center rounded-full border border-success-border bg-success-bg px-2 py-0.5 text-caption font-medium text-success-strong"
                    : "inline-flex items-center rounded-full border border-danger-border bg-danger-bg px-2 py-0.5 text-caption font-medium text-danger-strong"
                }
              >
                {targets.shop.isActive ? "Đang hoạt động" : "Đã tạm khóa"}
              </span>
            </div>
            <div className="flex items-center gap-3 text-caption font-medium">
              <Link
                href={`/shops/${targets.shop.slug}`}
                className="text-text-link hover:underline"
              >
                Trang công khai
              </Link>
              <Link
                href={`/admin/shops?keyword=${encodeURIComponent(targets.shop.slug)}`}
                className="text-text-link hover:underline"
              >
                Quản lý shop
              </Link>
            </div>
          </div>
          <p className="text-small font-medium text-text">
            {targets.shop.shopName}{" "}
            <span className="font-normal text-text-tertiary">
              (@{targets.shop.slug})
            </span>
          </p>
          <p className="text-caption text-text-secondary tabular">
            Chủ cửa hàng: {formatDisplayCode("USR", targets.shop.ownerId)}
          </p>
        </div>
      )}

      {targets.review && (
        <div className="rounded-lg border border-border-brand bg-surface-subtle/50 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-caption font-semibold text-text-tertiary tabular">
                <Star
                  className="size-3.5 text-warning fill-warning"
                  aria-hidden="true"
                />
                <span>
                  Đánh giá #{targets.review.id} ({targets.review.rating}/5)
                </span>
              </span>
              <span
                className={
                  targets.review.isHidden
                    ? "inline-flex items-center gap-1 rounded-full border border-danger-border bg-danger-bg px-2 py-0.5 text-caption font-medium text-danger-strong"
                    : "inline-flex items-center rounded-full border border-success-border bg-success-bg px-2 py-0.5 text-caption font-medium text-success-strong"
                }
              >
                {targets.review.isHidden && (
                  <EyeOff className="size-3" aria-hidden="true" />
                )}
                <span>{targets.review.isHidden ? "Đang ẩn" : "Hiển thị"}</span>
              </span>
            </div>
            <div className="flex items-center gap-3 text-caption font-medium">
              <Link
                href={`/admin/orders/${targets.review.orderId}`}
                className="text-text-link hover:underline tabular"
              >
                Đơn {formatDisplayCode("ORD", targets.review.orderId)}
              </Link>
              <Link
                href={`/admin/reviews?orderId=${targets.review.orderId}`}
                className="text-text-link hover:underline"
              >
                Quản lý đánh giá
              </Link>
            </div>
          </div>
          <p className="text-caption text-text-secondary">
            {REVIEW_ROLE_LABEL[targets.review.reviewRole]} · Người viết:{" "}
            <strong className="font-medium text-text">
              {targets.review.reviewerName ||
                formatDisplayCode("USR", targets.review.reviewerId)}
            </strong>
          </p>
          {targets.review.comment ? (
            <p className="rounded-md bg-surface px-3 py-2 text-small text-text whitespace-pre-line">
              {targets.review.comment}
            </p>
          ) : (
            <p className="text-caption italic text-text-tertiary">
              Không có nội dung nhận xét kèm theo.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
