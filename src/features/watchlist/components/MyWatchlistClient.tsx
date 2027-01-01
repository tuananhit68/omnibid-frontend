"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Heart } from "lucide-react";
import { getButtonClassName } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { AuctionCard } from "@/features/auction/components/AuctionCard";
import { ApiError } from "@/lib/api/types";
import { getErrorMessage } from "@/lib/errors";
import { useMyWatchlist } from "../hooks";

const PAGE_SIZE = 12;

export function MyWatchlistClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const pageParam = Number(searchParams.get("page") || "1");
  const page = Number.isNaN(pageParam) || pageParam < 1 ? 0 : pageParam - 1;

  const { data, isLoading, isFetching, isError, error, refetch } =
    useMyWatchlist({ page, size: PAGE_SIZE });

  const items = data?.content ?? [];
  const totalPages = data?.totalPages ?? 0;
  const totalElements = data?.totalElements ?? 0;

  const handlePageChange = (nextPage: number) => {
    const next = new URLSearchParams(searchParams.toString());
    if (nextPage > 0) next.set("page", String(nextPage + 1));
    else next.delete("page");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-h1 text-text">Phiên đang theo dõi</h1>
          <p className="text-small text-text-secondary">
            Theo dõi các phiên đấu giá bạn quan tâm và nhận thông báo trước khi mở hoặc sắp kết thúc.
          </p>
        </div>
        {!isLoading && !isError && (
          <p className="text-caption text-text-tertiary tabular">
            {totalElements} phiên{isFetching ? " · Đang cập nhật…" : ""}
          </p>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-96 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Không thể tải danh sách theo dõi"
          message={
            error instanceof ApiError
              ? getErrorMessage(error.code, error.message)
              : getErrorMessage("INTERNAL_ERROR")
          }
          onRetry={() => void refetch()}
        />
      ) : items.length === 0 ? (
        <Card className="p-6 md:p-8">
          <EmptyState
            icon={<Heart className="size-8" aria-hidden="true" />}
            title="Bạn chưa theo dõi phiên đấu giá nào"
            description="Nhấn biểu tượng trái tim trên các phiên đấu giá yêu thích để lưu lại và nhận nhắc trước giờ mở phiên."
            action={
              <Link
                href="/auctions"
                className={getButtonClassName({
                  variant: "primary",
                  size: "md",
                })}
              >
                Khám phá phiên đấu giá
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((auction) => (
              <AuctionCard key={auction.id} auction={auction} />
            ))}
          </div>

          {totalPages > 1 && (
            <Pagination
              page={page}
              totalPages={totalPages}
              totalElements={totalElements}
              pageSize={PAGE_SIZE}
              onPageChange={handlePageChange}
            />
          )}
        </>
      )}
    </div>
  );
}
