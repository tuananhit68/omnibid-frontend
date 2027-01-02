"use client";

import Link from "next/link";
import { ExternalLink, Store, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Modal } from "@/components/ui/Modal";
import { SafeImage } from "@/components/ui/SafeImage";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SellerTierBadge } from "@/features/shop/components/SellerTierBadge";
import { isApiError } from "@/lib/api/types";
import { formatDateTime, formatDisplayCode } from "@/lib/format";
import { useAdminShopDetail } from "../hooks";
import type { AdminShopActionTarget } from "./AdminShopActionModal";

export interface AdminShopDetailDrawerProps {
  shopId: number | null;
  onClose: () => void;
  onTriggerAction: (target: AdminShopActionTarget) => void;
}

export function AdminShopDetailDrawer({
  shopId,
  onClose,
  onTriggerAction,
}: AdminShopDetailDrawerProps) {
  const { data: shop, isLoading, isError, error, refetch } = useAdminShopDetail(
    shopId,
    shopId !== null
  );

  return (
    <Modal
      open={shopId !== null}
      onClose={onClose}
      title={shop ? shop.shopName : "Chi tiết cửa hàng"}
      description={shop ? `@${shop.slug} · Mã shop #${shop.id}` : undefined}
      icon={<Store className="text-primary-600" aria-hidden="true" />}
      maxWidth="lg"
    >
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : isError || !shop ? (
        <ErrorState
          message={
            isApiError(error)
              ? error.message
              : "Không tải được chi tiết cửa hàng."
          }
          onRetry={() => void refetch()}
        />
      ) : (
        <div className="space-y-5">
          {/* Ảnh bìa */}
          <div className="relative h-32 w-full overflow-hidden rounded-xl border border-border-subtle bg-surface-subtle">
            {shop.bannerUrl ? (
              <SafeImage
                src={shop.bannerUrl}
                alt={`Ảnh bìa ${shop.shopName}`}
                fill
                sizes="600px"
                className="size-full object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-text-tertiary">
                <Store className="size-10 opacity-40" aria-hidden="true" />
              </div>
            )}
          </div>

          {/* Trạng thái & Huy hiệu */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <SellerTierBadge tier={shop.sellerTier} />
              <span
                className={
                  shop.isActive
                    ? "inline-flex items-center rounded-full border border-success-border bg-success-bg px-2.5 py-0.5 text-caption font-medium text-success-strong"
                    : "inline-flex items-center rounded-full border border-danger-border bg-danger-bg px-2.5 py-0.5 text-caption font-medium text-danger-strong"
                }
              >
                {shop.isActive ? "Đang hoạt động" : "Đã tạm khóa"}
              </span>
            </div>

            {shop.isActive && (
              <Link
                href={`/shops/${shop.slug}`}
                className="inline-flex items-center gap-1 text-small font-medium text-text-link hover:underline"
              >
                <span>Trang công khai</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>

          {/* Lý do tạm khóa nếu có */}
          {!shop.isActive && (
            <div className="rounded-xl border border-danger-border bg-danger-bg p-3.5 space-y-1">
              <p className="inline-flex items-center gap-1.5 text-small font-semibold text-danger-strong">
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                <span>Cửa hàng đang bị tạm khóa</span>
              </p>
              <p className="text-small text-danger-strong whitespace-pre-line">
                {shop.deactivatedReason || "Không ghi nhận lý do."}
              </p>
              {shop.deactivatedAt && (
                <p className="text-caption text-danger-strong/80 tabular">
                  Thời điểm khóa: {formatDateTime(shop.deactivatedAt)}
                </p>
              )}
            </div>
          )}

          {/* Chỉ số cửa hàng */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg bg-surface-subtle p-3">
              <span className="label block">Điểm sao</span>
              <p className="mt-0.5 text-h4 font-bold text-text tabular">
                {shop.ratingCount > 0 ? shop.ratingAvg.toFixed(1) : "—"}
                <span className="ml-1 text-caption font-normal text-text-tertiary">
                  ({shop.ratingCount})
                </span>
              </p>
            </div>
            <div className="rounded-lg bg-surface-subtle p-3">
              <span className="label block">Điểm trọng số</span>
              <p className="mt-0.5 text-h4 font-bold text-primary-700 tabular">
                {shop.weightedScore.toFixed(2)}
              </p>
            </div>
            <div className="rounded-lg bg-surface-subtle p-3">
              <span className="label block">Đơn hoàn tất</span>
              <p className="mt-0.5 text-h4 font-bold text-text tabular">
                {shop.completedOrdersCount}
              </p>
            </div>
            <div className="rounded-lg bg-surface-subtle p-3">
              <span className="label block">Phiên đang mở</span>
              <p className="mt-0.5 text-h4 font-bold text-text tabular">
                {shop.openAuctionCount}
              </p>
            </div>
          </div>

          {/* Mô tả */}
          <div className="space-y-1">
            <h3 className="text-label font-medium text-text-tertiary">
              Mô tả cửa hàng
            </h3>
            <p className="rounded-lg bg-surface-subtle p-3 text-small text-text-secondary whitespace-pre-line">
              {shop.description || "Chủ cửa hàng chưa cập nhật mô tả."}
            </p>
          </div>

          {/* Chủ cửa hàng */}
          <div className="rounded-lg border border-border-subtle p-3.5 space-y-1.5 text-small">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-text">
                {shop.ownerName || formatDisplayCode("USR", shop.ownerId)}
              </span>
              <div className="flex items-center gap-2">
                {shop.ownerStatus && (
                  <StatusBadge statusType="user" value={shop.ownerStatus} />
                )}
                <Link
                  href={`/admin/users/${shop.ownerId}`}
                  className="text-caption font-medium text-text-link hover:underline"
                >
                  Hồ sơ người dùng
                </Link>
              </div>
            </div>
            <p className="text-caption text-text-secondary">
              {shop.ownerEmail || "—"} · Cảnh cáo:{" "}
              <strong className="text-text tabular">
                {shop.ownerWarningCount}
              </strong>
            </p>
            <p className="text-caption text-text-tertiary tabular">
              Tạo cửa hàng lúc {formatDateTime(shop.createdAt)}
            </p>
          </div>

          {/* Hành động nhanh */}
          <div className="flex items-center justify-end gap-2 border-t border-border-subtle pt-3">
            <Button type="button" variant="secondary" size="md" onClick={onClose}>
              Đóng
            </Button>
            {shop.isActive ? (
              <Button
                type="button"
                variant="danger-soft"
                size="md"
                onClick={() => {
                  onClose();
                  onTriggerAction({
                    id: shop.id,
                    shopName: shop.shopName,
                    slug: shop.slug,
                    mode: "deactivate",
                  });
                }}
              >
                Tạm khóa cửa hàng
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => {
                  onClose();
                  onTriggerAction({
                    id: shop.id,
                    shopName: shop.shopName,
                    slug: shop.slug,
                    mode: "reactivate",
                  });
                }}
              >
                Mở lại cửa hàng
              </Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
