"use client";

import { useState } from "react";
import { Flag, MessageSquare, Star } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { ReportModal, type ReportReviewTarget } from "@/features/report/components";
import { isApiError } from "@/lib/api/types";
import { useSession } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { useShopReviews } from "../hooks";

const PAGE_SIZE = 10;
const STAR_LEVELS = [5, 4, 3, 2, 1] as const;

export interface ShopReviewsSectionProps {
  slugOrId: string;
}

function StarRow({ rating }: { rating: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} trên 5 sao`}
    >
      {Array.from({ length: 5 }).map((_, idx) => {
        const filled = idx < rating;
        return (
          <Star
            key={idx}
            className={
              filled
                ? "size-4 text-warning fill-warning"
                : "size-4 text-border-strong"
            }
            aria-hidden="true"
          />
        );
      })}
    </span>
  );
}

export function ShopReviewsSection({ slugOrId }: ShopReviewsSectionProps) {
  const { user, isAuthenticated, isAdmin } = useSession();
  const [page, setPage] = useState(0);
  const [reportTarget, setReportTarget] = useState<ReportReviewTarget | null>(
    null
  );

  const { data, isLoading, isError, error, refetch } = useShopReviews(
    slugOrId,
    { page, size: PAGE_SIZE }
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        title="Không thể tải đánh giá cửa hàng"
        message={isApiError(error) ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    );
  }

  const totalRatings = data.ratingCount;
  const reviews = data.reviews.content;

  return (
    <div className="space-y-6">
      {/* Tổng quan phân bổ sao 1–5 */}
      <Card className="p-5 md:p-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="flex flex-col items-center justify-center rounded-xl bg-surface-subtle px-5 py-5 text-center sm:w-52 shrink-0">
            {totalRatings > 0 ? (
              <>
                <p className="text-display font-bold text-text tabular">
                  {data.ratingAvg.toFixed(1)}
                </p>
                <div className="mt-1">
                  <StarRow rating={Math.round(data.ratingAvg)} />
                </div>
                <p className="mt-2 text-small text-text-secondary tabular whitespace-nowrap">
                  {totalRatings} lượt đánh giá
                </p>
                <p className="mt-0.5 text-caption text-text-tertiary tabular whitespace-nowrap">
                  Điểm trọng số: {data.weightedScore.toFixed(2)}
                </p>
              </>
            ) : (
              <>
                <div className="flex size-10 items-center justify-center rounded-full bg-surface text-text-tertiary mb-2">
                  <Star className="size-5" aria-hidden="true" />
                </div>
                <p className="text-small font-semibold text-text whitespace-nowrap">
                  Chưa có đánh giá
                </p>
                <p className="mt-1 text-caption text-text-tertiary">
                  Điểm uy tín sẽ tính sau đơn hoàn tất
                </p>
              </>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            {STAR_LEVELS.map((star) => {
              const count = data.ratingBreakdown[String(star)] ?? 0;
              const pct =
                totalRatings > 0 ? Math.round((count / totalRatings) * 100) : 0;

              return (
                <div key={star} className="flex items-center gap-3 text-small">
                  <span className="inline-flex w-10 shrink-0 items-center justify-end gap-1 font-medium text-text tabular whitespace-nowrap">
                    <span>{star}</span>
                    <Star
                      className="size-3.5 text-warning fill-warning shrink-0"
                      aria-hidden="true"
                    />
                  </span>
                  <div
                    className="h-2.5 min-w-24 flex-1 overflow-hidden rounded-full bg-border"
                    style={{ backgroundColor: "var(--color-border)" }}
                  >
                    <div
                      className="h-full rounded-full bg-warning transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: "var(--color-warning)",
                      }}
                    />
                  </div>
                  <span className="w-16 shrink-0 text-right text-caption text-text-secondary tabular whitespace-nowrap">
                    {count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Danh sách review */}
      {reviews.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            icon={<MessageSquare className="size-7" aria-hidden="true" />}
            title="Chưa có đánh giá nào cho cửa hàng này"
            description="Đánh giá từ người mua sau khi hoàn tất đơn hàng sẽ hiển thị tại đây."
          />
        </Card>
      ) : (
        <>
          <Card className="p-0 md:p-0 overflow-hidden">
            <div className="divide-y divide-border-subtle">
              {reviews.map((review) => (
                <article
                  key={review.id}
                  className="space-y-2 p-4 sm:px-5 sm:py-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-small font-semibold text-text">
                        {review.reviewerName}
                      </span>
                      <StarRow rating={review.rating} />
                    </div>
                    <div className="flex items-center gap-2 text-caption text-text-tertiary tabular">
                      <time dateTime={review.createdAt}>
                        {formatDateTime(review.createdAt)}
                      </time>
                      {review.editedAt && <span>· Đã chỉnh sửa</span>}
                      {isAuthenticated &&
                        !isAdmin &&
                        user?.id !== review.reviewerId && (
                          <button
                            type="button"
                            onClick={() =>
                              setReportTarget({
                                id: review.id,
                                rating: review.rating,
                                reviewerName: review.reviewerName,
                                comment: review.comment,
                              })
                            }
                            aria-label="Báo cáo đánh giá này"
                            title="Báo cáo đánh giá"
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-caption text-text-tertiary hover:bg-danger-bg hover:text-danger transition-colors focus-visible:outline-2 focus-visible:outline-focus"
                          >
                            <Flag className="size-3" aria-hidden="true" />
                            <span>Báo cáo</span>
                          </button>
                        )}
                    </div>
                  </div>

                  {review.comment ? (
                    <p className="text-body text-text-secondary whitespace-pre-line">
                      {review.comment}
                    </p>
                  ) : (
                    <p className="text-small text-text-tertiary italic">
                      Người mua không để lại nhận xét chi tiết.
                    </p>
                  )}
                </article>
              ))}
            </div>
          </Card>

          {data.reviews.totalPages > 1 && (
            <Pagination
              page={page}
              totalPages={data.reviews.totalPages}
              totalElements={data.reviews.totalElements}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          )}
        </>
      )}

      <ReportModal
        open={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        reviewTarget={reportTarget ?? undefined}
      />
    </div>
  );
}
