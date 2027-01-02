"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { AdminAuctionItem } from "@/lib/api/contract";
import { isApiError } from "@/lib/api/types";
import {
  formatDateTime,
  formatDisplayCode,
  formatMoney,
  formatNumber,
} from "@/lib/format";
import { AUCTION_STATUS_META, AuctionStatus } from "@/types/enums";
import { SearchIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CsvExportButton } from "../../shared/CsvExportButton";
import { useDebouncedValue } from "../../shared/useDebouncedValue";
import { useAdminAuctions } from "../hooks";

const PAGE_SIZE = 20;

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  ...(Object.values(AuctionStatus) as AuctionStatus[]).map((s) => ({
    value: s,
    label: AUCTION_STATUS_META[s].label,
  })),
];

export function AdminAuctionsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlKeyword = searchParams.get("keyword") ?? "";
  const urlStatus = (searchParams.get("status") ?? "") as AuctionStatus | "";
  const urlSellerId = searchParams.get("sellerId") ?? "";
  const urlPage = Math.max(0, Number(searchParams.get("page") ?? "0") || 0);

  const [keywordInput, setKeywordInput] = useState(urlKeyword);
  const [sellerIdInput, setSellerIdInput] = useState(urlSellerId);
  const debouncedKeyword = useDebouncedValue(keywordInput, 300);
  const debouncedSellerId = useDebouncedValue(sellerIdInput, 300);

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
    if (debouncedKeyword !== urlKeyword) {
      updateUrl({ keyword: debouncedKeyword.trim() || undefined, page: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedKeyword]);

  useEffect(() => {
    if (debouncedSellerId !== urlSellerId) {
      const cleaned = debouncedSellerId.replace(/\D/g, "");
      updateUrl({ sellerId: cleaned || undefined, page: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSellerId]);

  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminAuctions({
      keyword: urlKeyword || undefined,
      status: urlStatus || undefined,
      sellerId: urlSellerId ? Number(urlSellerId) : undefined,
      page: urlPage,
      size: PAGE_SIZE,
      sort: "createdAt,desc",
    });

  const auctions = useMemo(() => data?.content ?? [], [data?.content]);
  const totalPages = data?.totalPages ?? 0;
  const totalElements = data?.totalElements ?? 0;
  const hasFilters = Boolean(urlKeyword || urlStatus || urlSellerId);

  const columns: Column<AdminAuctionItem>[] = useMemo(
    () => [
      {
        key: "title",
        header: "Phiên đấu giá",
        className: "max-w-52",
        render: (row) => (
          <div className="min-w-0 max-w-52">
            <Link
              href={`/admin/auctions/${row.id}`}
              title={row.title}
              className="block truncate font-medium text-text hover:text-primary-600"
            >
              {row.title}
            </Link>
            <span className="text-caption text-text-tertiary tabular">
              {formatDisplayCode("AUC", row.id)} · {row.seller.fullName}
            </span>
          </div>
        ),
      },
      {
        key: "currentPrice",
        header: "Giá hiện tại",
        align: "right",
        render: (row) => (
          <span className="font-semibold text-text tabular">
            {formatMoney(row.currentPrice)}
          </span>
        ),
      },
      {
        key: "reservePrice",
        header: "Giá sàn",
        align: "right",
        render: (row) => (
          <span className="text-small text-text-secondary tabular">
            {row.reservePrice != null ? formatMoney(row.reservePrice) : "Không"}
          </span>
        ),
      },
      {
        key: "bidCount",
        header: "Lượt",
        align: "right",
        render: (row) => (
          <span className="text-small text-text tabular">
            {formatNumber(row.bidCount)}
          </span>
        ),
      },
      {
        key: "timeRange",
        header: "Thời gian",
        render: (row) => (
          <div className="text-caption text-text-secondary tabular leading-snug">
            <div>{formatDateTime(row.startTime, "DD/MM/YY HH:mm")}</div>
            <div className="text-text-tertiary">
              → {formatDateTime(row.endTime, "DD/MM/YY HH:mm")}
            </div>
          </div>
        ),
      },
      {
        key: "status",
        header: "Trạng thái",
        render: (row) => <StatusBadge statusType="auction" value={row.status} />,
      },
      {
        key: "actions",
        header: "Thao tác",
        align: "right",
        sticky: "right",
        render: (row) => (
          <Link
            href={`/admin/auctions/${row.id}`}
            className="inline-flex h-8 items-center justify-center rounded-md border border-border-brand px-3 text-caption font-medium text-text hover:bg-surface-subtle"
          >
            Xem
          </Link>
        ),
      },
    ],
    []
  );

  const errorMessage = isError
    ? isApiError(error)
      ? error.message
      : "Không tải được danh sách phiên đấu giá."
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1 text-text">Quản lý phiên đấu giá</h1>
          {isLoading ? (
            <Skeleton className="mt-2 h-4 w-40" />
          ) : (
            <p className="mt-1 text-small text-text-secondary">
              Tổng cộng {totalElements} phiên
              {isFetching ? " · Đang cập nhật..." : ""}
            </p>
          )}
        </div>
        <CsvExportButton
          resource="auctions"
          params={{ status: urlStatus || undefined }}
        />
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <Input
              aria-label="Tìm theo tên sản phẩm, mã phiên hoặc người bán"
              placeholder="Tìm theo tên sản phẩm, mã phiên..."
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              leftIcon={<SearchIcon className="size-4" />}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              aria-label="Lọc theo trạng thái phiên"
              value={urlStatus}
              options={STATUS_OPTIONS}
              onChange={(e) => updateUrl({ status: e.target.value, page: 0 })}
            />
          </div>
          <div className="md:col-span-3">
            <Input
              aria-label="Lọc theo ID người bán"
              placeholder="Mã người bán (ví dụ: 2)"
              inputMode="numeric"
              value={sellerIdInput}
              onChange={(e) => setSellerIdInput(e.target.value)}
            />
          </div>
          <div className="md:col-span-1 flex items-center justify-end">
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setKeywordInput("");
                  setSellerIdInput("");
                  updateUrl({
                    keyword: undefined,
                    status: undefined,
                    sellerId: undefined,
                    page: 0,
                  });
                }}
              >
                Đặt lại
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="hidden md:block">
        <DataTable
          columns={columns}
          data={auctions}
          keyExtractor={(row) => row.id}
          loading={isLoading}
          error={errorMessage}
          onRetry={() => refetch()}
          emptyText={
            hasFilters
              ? "Không tìm thấy phiên đấu giá phù hợp với bộ lọc."
              : "Chưa có phiên đấu giá nào."
          }
          emptyAction={
            hasFilters ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setKeywordInput("");
                  setSellerIdInput("");
                  updateUrl({
                    keyword: undefined,
                    status: undefined,
                    sellerId: undefined,
                    page: 0,
                  });
                }}
              >
                Xóa bộ lọc
              </Button>
            ) : undefined
          }
        />
      </div>

      {/* Thẻ mobile */}
      <div className="space-y-3 md:hidden">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <Card key={idx} className="p-4 space-y-3">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </Card>
          ))
        ) : errorMessage ? (
          <Card className="p-6 text-center space-y-3">
            <p className="text-body text-danger font-medium">{errorMessage}</p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Thử lại
            </Button>
          </Card>
        ) : auctions.length === 0 ? (
          <Card className="p-6 text-center space-y-3">
            <p className="text-body text-text-tertiary">
              {hasFilters
                ? "Không tìm thấy phiên đấu giá phù hợp với bộ lọc."
                : "Chưa có phiên đấu giá nào."}
            </p>
          </Card>
        ) : (
          auctions.map((row) => (
            <Card key={row.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    href={`/admin/auctions/${row.id}`}
                    className="block text-small font-semibold text-text hover:text-primary-600 line-clamp-2"
                  >
                    {row.title}
                  </Link>
                  <p className="text-caption text-text-tertiary tabular">
                    {formatDisplayCode("AUC", row.id)} · {row.seller.fullName}
                  </p>
                </div>
                <StatusBadge statusType="auction" value={row.status} />
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-lg bg-surface-subtle p-3 text-caption">
                <div>
                  <span className="text-text-tertiary">Giá hiện tại</span>
                  <p className="font-semibold text-primary-700 tabular">
                    {formatMoney(row.currentPrice)}
                  </p>
                </div>
                <div>
                  <span className="text-text-tertiary">Lượt đặt</span>
                  <p className="font-medium text-text tabular">
                    {formatNumber(row.bidCount)} lượt
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border-subtle pt-3">
                <span className="text-caption text-text-tertiary tabular">
                  Kết thúc {formatDateTime(row.endTime, "DD/MM/YY HH:mm")}
                </span>
                <Link
                  href={`/admin/auctions/${row.id}`}
                  className="inline-flex min-h-11 items-center justify-center rounded-md border border-border-brand px-4 text-small font-medium text-text hover:bg-surface-subtle"
                >
                  Xem chi tiết
                </Link>
              </div>
            </Card>
          ))
        )}
      </div>

      {totalPages > 1 && (
        <Pagination
          page={urlPage}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={PAGE_SIZE}
          onPageChange={(nextPage) => updateUrl({ page: nextPage })}
        />
      )}
    </div>
  );
}
