"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { isApiError } from "@/lib/api/types";
import { ReviewRole } from "@/types/enums";
import { CsvExportButton } from "../../shared/CsvExportButton";
import { useDebouncedValue } from "../../shared/useDebouncedValue";
import { useAdminReviews } from "../hooks";
import type { ReviewHiddenFilter } from "../types";
import {
  AdminReviewActionModal,
  type AdminReviewActionTarget,
} from "./AdminReviewActionModal";
import { buildAdminReviewColumns } from "./review-columns";

const PAGE_SIZE = 20;

const ROLE_OPTIONS = [
  { value: "", label: "Tất cả vai trò" },
  { value: ReviewRole.BUYER_TO_SELLER, label: "Người mua → Người bán" },
  { value: ReviewRole.SELLER_TO_BUYER, label: "Người bán → Người mua" },
];

const HIDDEN_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "false", label: "Đang hiển thị" },
  { value: "true", label: "Đã ẩn" },
];

const RATING_OPTIONS = [
  { value: "", label: "Tất cả mức sao" },
  { value: "5", label: "5 sao" },
  { value: "4", label: "4 sao" },
  { value: "3", label: "3 sao" },
  { value: "2", label: "2 sao" },
  { value: "1", label: "1 sao" },
];

export function AdminReviewsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlRole = (searchParams.get("role") ?? "") as ReviewRole | "";
  const urlIsHidden = (searchParams.get("isHidden") ?? "") as ReviewHiddenFilter;
  const urlRatingStr = searchParams.get("rating") ?? "";
  const urlKeyword = searchParams.get("keyword") ?? "";
  const urlOrderIdStr = searchParams.get("orderId") ?? "";
  const urlPage = Math.max(0, Number(searchParams.get("page") ?? "0") || 0);

  const [keywordInput, setKeywordInput] = useState(urlKeyword);
  const [orderIdInput, setOrderIdInput] = useState(urlOrderIdStr);
  const debouncedKeyword = useDebouncedValue(keywordInput, 350);
  const debouncedOrderId = useDebouncedValue(orderIdInput, 350);

  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [actionTarget, setActionTarget] =
    useState<AdminReviewActionTarget | null>(null);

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
    const nextKw = debouncedKeyword.trim();
    const nextOrd = debouncedOrderId.replace(/\D+/g, "");
    if (nextKw !== urlKeyword || nextOrd !== urlOrderIdStr) {
      const next = new URLSearchParams(searchParams.toString());
      if (nextKw) next.set("keyword", nextKw);
      else next.delete("keyword");
      if (nextOrd) next.set("orderId", nextOrd);
      else next.delete("orderId");
      next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  }, [
    debouncedKeyword,
    debouncedOrderId,
    pathname,
    router,
    searchParams,
    urlKeyword,
    urlOrderIdStr,
  ]);

  const parsedRating = Number(urlRatingStr);
  const parsedOrderId = Number(urlOrderIdStr);

  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminReviews({
      role: urlRole,
      isHidden: urlIsHidden,
      rating:
        Number.isInteger(parsedRating) && parsedRating >= 1 && parsedRating <= 5
          ? parsedRating
          : undefined,
      keyword: urlKeyword,
      orderId:
        Number.isInteger(parsedOrderId) && parsedOrderId > 0
          ? parsedOrderId
          : undefined,
      page: urlPage,
      size: PAGE_SIZE,
      sort: "createdAt,desc",
    });

  const reviews = useMemo(() => data?.content ?? [], [data?.content]);
  const totalPages = data?.totalPages ?? 0;
  const totalElements = data?.totalElements ?? 0;
  const hasFilters = Boolean(
    urlRole || urlIsHidden || urlRatingStr || urlKeyword || urlOrderIdStr
  );

  const toggleExpand = useCallback((id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const columns = useMemo(
    () =>
      buildAdminReviewColumns({
        expandedIds,
        onToggleExpand: toggleExpand,
        onAction: setActionTarget,
      }),
    [expandedIds, toggleExpand]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1 text-text">Quản lý đánh giá</h1>
          <p className="mt-1 text-small text-text-secondary tabular">
            {totalElements} đánh giá
            {isFetching && !isLoading ? " · Đang cập nhật..." : ""}
          </p>
        </div>
        <CsvExportButton
          resource="reviews"
          params={{ keyword: urlKeyword || undefined }}
        />
      </div>

      {/* Bộ lọc */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Input
              aria-label="Tìm theo nội dung nhận xét"
              placeholder="Tìm nội dung đánh giá..."
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              leftIcon={<Search className="size-4" aria-hidden="true" />}
            />
          </div>
          <div className="lg:col-span-2">
            <Input
              aria-label="Lọc theo mã đơn hàng"
              placeholder="Mã đơn (vd. 12)"
              inputMode="numeric"
              value={orderIdInput}
              onChange={(e) => setOrderIdInput(e.target.value)}
            />
          </div>
          <div className="lg:col-span-2">
            <Select
              aria-label="Lọc vai trò đánh giá"
              value={urlRole}
              options={ROLE_OPTIONS}
              onChange={(e) => updateUrl({ role: e.target.value, page: 0 })}
            />
          </div>
          <div className="lg:col-span-2">
            <Select
              aria-label="Lọc trạng thái ẩn hiện"
              value={urlIsHidden}
              options={HIDDEN_OPTIONS}
              onChange={(e) => updateUrl({ isHidden: e.target.value, page: 0 })}
            />
          </div>
          <div className="lg:col-span-2">
            <Select
              aria-label="Lọc số sao"
              value={urlRatingStr}
              options={RATING_OPTIONS}
              onChange={(e) => updateUrl({ rating: e.target.value, page: 0 })}
            />
          </div>
        </div>
      </Card>

      {isError ? (
        <ErrorState
          message={
            isApiError(error)
              ? error.message
              : "Không tải được danh sách đánh giá."
          }
          onRetry={() => void refetch()}
        />
      ) : !isLoading && reviews.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            icon={<Star className="size-8" aria-hidden="true" />}
            title="Không tìm thấy đánh giá nào"
            description={
              hasFilters
                ? "Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm."
                : "Chưa có đánh giá giao dịch nào trong hệ thống."
            }
            action={
              hasFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setKeywordInput("");
                    setOrderIdInput("");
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
            data={reviews}
            keyExtractor={(row) => row.id}
            loading={isLoading}
            emptyText="Chưa có đánh giá nào."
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

      <AdminReviewActionModal
        target={actionTarget}
        onClose={() => setActionTarget(null)}
      />
    </div>
  );
}
