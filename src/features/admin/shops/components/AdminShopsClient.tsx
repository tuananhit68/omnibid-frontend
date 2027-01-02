"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ExternalLink, Search, Star, Store } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SellerTierBadge } from "@/features/shop/components/SellerTierBadge";
import type { AdminShopItem } from "@/lib/api/contract";
import { isApiError } from "@/lib/api/types";
import { SellerTier, UserStatus } from "@/types/enums";
import { CsvExportButton } from "../../shared/CsvExportButton";
import { useDebouncedValue } from "../../shared/useDebouncedValue";
import { useAdminShops } from "../hooks";
import type { ShopActiveFilter } from "../types";
import {
  AdminShopActionModal,
  type AdminShopActionTarget,
} from "./AdminShopActionModal";
import { AdminShopDetailDrawer } from "./AdminShopDetailDrawer";

const PAGE_SIZE = 20;

const ACTIVE_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "true", label: "Đang hoạt động" },
  { value: "false", label: "Đã tạm khóa" },
];

const TIER_OPTIONS = [
  { value: "", label: "Tất cả huy hiệu" },
  { value: SellerTier.TOP_RATED, label: "Uy tín cao" },
  { value: SellerTier.TRUSTED, label: "Đáng tin cậy" },
  { value: SellerTier.NEW, label: "Người bán mới" },
];

const SORT_OPTIONS = [
  { value: "createdAt,desc", label: "Mới tạo nhất" },
  { value: "weightedScore,desc", label: "Điểm trọng số cao nhất" },
  { value: "ratingCount,desc", label: "Nhiều đánh giá nhất" },
  { value: "completedOrdersCount,desc", label: "Nhiều đơn hoàn tất nhất" },
];

export function AdminShopsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlKeyword = searchParams.get("keyword") ?? "";
  const urlIsActive = (searchParams.get("isActive") ?? "") as ShopActiveFilter;
  const urlTier = (searchParams.get("tier") ?? "") as SellerTier | "";
  const urlSort = searchParams.get("sort") ?? "createdAt,desc";
  const urlPage = Math.max(0, Number(searchParams.get("page") ?? "0") || 0);

  const [keywordInput, setKeywordInput] = useState(urlKeyword);
  const debouncedKeyword = useDebouncedValue(keywordInput, 350);

  const [detailShopId, setDetailShopId] = useState<number | null>(null);
  const [actionTarget, setActionTarget] =
    useState<AdminShopActionTarget | null>(null);

  const updateUrl = (updates: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === undefined || v === "" || (k === "page" && Number(v) === 0)) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  useEffect(() => {
    const trimmed = debouncedKeyword.trim();
    if (trimmed !== urlKeyword) {
      const next = new URLSearchParams(searchParams.toString());
      if (trimmed) next.set("keyword", trimmed);
      else next.delete("keyword");
      next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  }, [debouncedKeyword, pathname, router, searchParams, urlKeyword]);

  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminShops({
      keyword: urlKeyword,
      isActive: urlIsActive,
      tier: urlTier,
      sort: urlSort,
      page: urlPage,
      size: PAGE_SIZE,
    });

  const shops = useMemo(() => data?.content ?? [], [data?.content]);
  const totalPages = data?.totalPages ?? 0;
  const totalElements = data?.totalElements ?? 0;
  const hasFilters = Boolean(urlKeyword || urlIsActive || urlTier);

  const columns: Column<AdminShopItem>[] = useMemo(
    () => [
      {
        key: "shop",
        header: "Cửa hàng",
        render: (row) => (
          <div className="min-w-44 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-text">{row.shopName}</span>
              {row.isActive && (
                <Link
                  href={`/shops/${row.slug}`}
                  title="Mở trang công khai"
                  aria-label={`Mở trang công khai ${row.shopName}`}
                  className="text-text-tertiary hover:text-primary-600"
                >
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
            <p className="text-caption text-text-tertiary">@{row.slug}</p>
          </div>
        ),
      },
      {
        key: "owner",
        header: "Chủ cửa hàng",
        render: (row) => (
          <div className="min-w-40 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href={`/admin/users/${row.ownerId}`}
                className="font-medium text-text hover:text-primary-600 hover:underline"
              >
                {row.ownerName || `USR-${row.ownerId}`}
              </Link>
              {row.ownerStatus === UserStatus.BANNED && (
                <StatusBadge statusType="user" value={UserStatus.BANNED} />
              )}
            </div>
            <p className="text-caption text-text-secondary">
              {row.ownerEmail || "—"}
            </p>
            {row.ownerWarningCount > 0 && (
              <p className="text-caption text-warning-strong tabular">
                {row.ownerWarningCount} cảnh cáo
              </p>
            )}
          </div>
        ),
      },
      {
        key: "tier",
        header: "Huy hiệu",
        render: (row) => <SellerTierBadge tier={row.sellerTier} size="sm" />,
      },
      {
        key: "reputation",
        header: "Uy tín & đơn",
        render: (row) => (
          <div className="space-y-0.5 tabular text-small">
            <p className="inline-flex items-center gap-1 font-semibold text-text">
              <Star
                className="size-3.5 text-warning fill-warning"
                aria-hidden="true"
              />
              <span>
                {row.ratingCount > 0 ? row.ratingAvg.toFixed(1) : "—"}
              </span>
              <span className="text-caption font-normal text-text-tertiary">
                ({row.ratingCount} đánh giá)
              </span>
            </p>
            <p className="text-caption text-text-secondary">
              {row.completedOrdersCount} đơn hoàn tất · Điểm{" "}
              {row.weightedScore.toFixed(2)}
            </p>
          </div>
        ),
      },
      {
        key: "status",
        header: "Trạng thái",
        render: (row) => (
          <div className="max-w-52 space-y-1">
            <span
              className={
                row.isActive
                  ? "inline-flex items-center rounded-full border border-success-border bg-success-bg px-2.5 py-0.5 text-caption font-medium text-success-strong whitespace-nowrap"
                  : "inline-flex items-center rounded-full border border-danger-border bg-danger-bg px-2.5 py-0.5 text-caption font-medium text-danger-strong whitespace-nowrap"
              }
            >
              {row.isActive ? "Đang hoạt động" : "Đã tạm khóa"}
            </span>
            {!row.isActive && row.deactivatedReason && (
              <p
                title={row.deactivatedReason}
                className="line-clamp-2 text-caption text-text-secondary"
              >
                {row.deactivatedReason}
              </p>
            )}
          </div>
        ),
      },
      {
        key: "actions",
        header: "Hành động",
        align: "right",
        render: (row) => (
          <div className="flex items-center justify-end gap-2 whitespace-nowrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDetailShopId(row.id)}
            >
              Chi tiết
            </Button>
            {row.isActive ? (
              <Button
                type="button"
                variant="danger-soft"
                size="sm"
                onClick={() =>
                  setActionTarget({
                    id: row.id,
                    shopName: row.shopName,
                    slug: row.slug,
                    mode: "deactivate",
                  })
                }
              >
                Tạm khóa
              </Button>
            ) : (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setActionTarget({
                    id: row.id,
                    shopName: row.shopName,
                    slug: row.slug,
                    mode: "reactivate",
                  })
                }
              >
                Mở lại
              </Button>
            )}
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1 text-text">Quản lý cửa hàng</h1>
          <p className="mt-1 text-small text-text-secondary tabular">
            {totalElements} cửa hàng
            {isFetching && !isLoading ? " · Đang cập nhật..." : ""}
          </p>
        </div>
        <CsvExportButton resource="shops" params={{ keyword: urlKeyword || undefined }} />
      </div>

      {/* Bộ lọc */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <Input
              aria-label="Tìm theo tên cửa hàng, slug hoặc chủ shop"
              placeholder="Tìm tên cửa hàng, slug, chủ shop..."
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              leftIcon={<Search className="size-4" aria-hidden="true" />}
            />
          </div>
          <div className="md:col-span-2">
            <Select
              aria-label="Lọc trạng thái cửa hàng"
              value={urlIsActive}
              options={ACTIVE_OPTIONS}
              onChange={(e) =>
                updateUrl({ isActive: e.target.value, page: 0 })
              }
            />
          </div>
          <div className="md:col-span-3">
            <Select
              aria-label="Lọc theo huy hiệu uy tín"
              value={urlTier}
              options={TIER_OPTIONS}
              onChange={(e) => updateUrl({ tier: e.target.value, page: 0 })}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              aria-label="Sắp xếp danh sách cửa hàng"
              value={urlSort}
              options={SORT_OPTIONS}
              onChange={(e) => updateUrl({ sort: e.target.value, page: 0 })}
            />
          </div>
        </div>
      </Card>

      {isError ? (
        <ErrorState
          message={
            isApiError(error)
              ? error.message
              : "Không tải được danh sách cửa hàng."
          }
          onRetry={() => void refetch()}
        />
      ) : !isLoading && shops.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            icon={<Store className="size-8" aria-hidden="true" />}
            title="Không tìm thấy cửa hàng nào"
            description={
              hasFilters
                ? "Thử xóa bộ lọc hoặc từ khóa tìm kiếm khác."
                : "Chưa có cửa hàng nào trong hệ thống."
            }
            action={
              hasFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setKeywordInput("");
                    router.replace(pathname, { scroll: false });
                  }}
                >
                  Xóa bộ lọc
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <>
          <DataTable
            columns={columns}
            data={shops}
            keyExtractor={(row) => row.id}
            loading={isLoading}
            emptyText="Chưa có cửa hàng nào."
          />
          {totalPages > 1 && (
            <Pagination
              page={urlPage}
              totalPages={totalPages}
              totalElements={totalElements}
              pageSize={PAGE_SIZE}
              onPageChange={(nextPage) => updateUrl({ page: nextPage })}
            />
          )}
        </>
      )}

      <AdminShopDetailDrawer
        shopId={detailShopId}
        onClose={() => setDetailShopId(null)}
        onTriggerAction={(target) => setActionTarget(target)}
      />

      <AdminShopActionModal
        target={actionTarget}
        onClose={() => setActionTarget(null)}
      />
    </div>
  );
}
