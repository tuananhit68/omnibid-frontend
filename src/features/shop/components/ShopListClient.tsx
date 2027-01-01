"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, Store } from "lucide-react";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { SpinnerIcon } from "@/components/icons";
import { isApiError } from "@/lib/api/types";
import { usePublicShops } from "../hooks";
import type { ShopSortOption } from "../types";
import { ShopCard } from "./ShopCard";

const PAGE_SIZE = 12;

const ALLOWED_SORTS: ShopSortOption[] = [
  "weightedScore,desc",
  "completedOrdersCount,desc",
  "createdAt,desc",
];

const SORT_OPTIONS: Array<{ value: ShopSortOption; label: string }> = [
  { value: "weightedScore,desc", label: "Uy tín cao nhất" },
  { value: "completedOrdersCount,desc", label: "Nhiều đơn hoàn tất" },
  { value: "createdAt,desc", label: "Mới tham gia" },
];

function normalizeSort(raw: string | null): ShopSortOption {
  if (raw && (ALLOWED_SORTS as string[]).includes(raw)) {
    return raw as ShopSortOption;
  }
  return "weightedScore,desc";
}

export function ShopListClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const keyword = searchParams.get("keyword") || undefined;
  const sort = normalizeSort(searchParams.get("sort"));
  const pageParam = Number(searchParams.get("page") || "1");
  const page = Number.isNaN(pageParam) || pageParam < 1 ? 0 : pageParam - 1;

  const [keywordInput, setKeywordInput] = useState(keyword ?? "");
  const [syncedKeyword, setSyncedKeyword] = useState(keyword ?? "");

  if ((keyword ?? "") !== syncedKeyword) {
    setSyncedKeyword(keyword ?? "");
    setKeywordInput(keyword ?? "");
  }

  const updateParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (v === undefined || v === "") next.delete(k);
        else next.set(k, v);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  useEffect(() => {
    const trimmed = keywordInput.trim();
    const current = (keyword ?? "").trim();
    if (trimmed === current) return;

    const timer = window.setTimeout(() => {
      updateParams({
        keyword: trimmed || undefined,
        page: undefined,
      });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [keywordInput, keyword, updateParams]);

  const { data, isLoading, isFetching, isError, error, refetch } =
    usePublicShops({
      keyword,
      sort,
      page,
      size: PAGE_SIZE,
    });

  const shops = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;

  const handleReset = () => {
    setKeywordInput("");
    router.replace(pathname, { scroll: false });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: "Trang chủ", href: "/" },
            { label: "Cửa hàng" },
          ]}
        />
        <div className="space-y-1">
          <h1 className="text-h1 text-text">Cửa hàng uy tín</h1>
          <p className="text-body text-text-secondary">
            Khám phá các gian hàng người bán theo điểm uy tín, đánh giá và số đơn hoàn tất.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-border-brand bg-surface p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-text-placeholder"
            aria-hidden="true"
          />
          <input
            type="search"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            placeholder="Tìm theo tên cửa hàng…"
            aria-label="Tìm theo tên cửa hàng"
            className="h-11 w-full rounded-md border border-border-brand bg-surface-subtle pl-10 pr-3 text-body-lg md:text-small text-text placeholder:text-text-placeholder transition-colors focus-visible:border-primary-600 focus-visible:bg-surface focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 md:justify-end">
          <p className="inline-flex items-center gap-2 text-small text-text-secondary tabular">
            <span>{totalElements} cửa hàng</span>
            {isFetching && !isLoading && (
              <SpinnerIcon className="size-4 animate-spin text-primary-600" />
            )}
          </p>
          <div className="w-full sm:w-56">
            <Select
              aria-label="Sắp xếp cửa hàng"
              value={sort}
              onChange={(e) =>
                updateParams({ sort: e.target.value, page: undefined })
              }
              options={SORT_OPTIONS}
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Không thể tải danh sách cửa hàng"
          message={isApiError(error) ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : shops.length === 0 ? (
        <EmptyState
          icon={<Store className="size-8" aria-hidden="true" />}
          title={
            keyword
              ? "Không tìm thấy cửa hàng phù hợp"
              : "Chưa có cửa hàng nào hoạt động"
          }
          description={
            keyword
              ? "Thử thay đổi từ khóa tìm kiếm để xem các cửa hàng khác."
              : "Các gian hàng người bán sẽ xuất hiện tại đây khi có hoạt động."
          }
          action={
            keyword ? (
              <Button variant="outline" onClick={handleReset}>
                Xóa từ khóa
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shops.map((shop) => (
              <ShopCard key={shop.id} shop={shop} />
            ))}
          </div>

          {data && data.totalPages > 1 && (
            <Pagination
              page={page}
              totalPages={data.totalPages}
              totalElements={data.totalElements}
              pageSize={PAGE_SIZE}
              onPageChange={(nextPage) =>
                updateParams({
                  page: nextPage > 0 ? String(nextPage + 1) : undefined,
                })
              }
            />
          )}
        </>
      )}
    </div>
  );
}
