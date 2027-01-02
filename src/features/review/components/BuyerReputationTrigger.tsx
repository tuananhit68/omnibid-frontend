"use client";

import { useState } from "react";
import { Flag, MessageSquare, Star } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { ReportModal, type ReportReviewTarget } from "@/features/report/components";
import { ApiError } from "@/lib/api/types";
import { useSession } from "@/lib/auth/session";
import { getErrorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import { ReviewRole } from "@/types/enums";
import { usePublicUserReviews } from "../hooks";

const STAR_LEVELS = [5, 4, 3, 2, 1] as const;
const PAGE_SIZE = 10;

export interface BuyerReputationTriggerProps {
  buyerId: number;
  buyerName: string;
}

export function BuyerReputationTrigger({
  buyerId,
  buyerName,
}: BuyerReputationTriggerProps) {
  const { user, isAuthenticated, isAdmin } = useSession();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [reportTarget, setReportTarget] = useState<ReportReviewTarget | null>(
    null
  );

  const { data, isLoading, isError, error, refetch } = usePublicUserReviews(
    buyerId,
    { role: ReviewRole.SELLER_TO_BUYER, page, size: PAGE_SIZE },
    open
  );

  const totalRatings = data?.ratingCount ?? 0;
  const reviews = data?.reviews.content ?? [];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 rounded-md border border-border-brand bg-surface-subtle px-2 py-0.5 text-caption font-medium text-primary-600 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
      >
        <Star className="size-3 text-warning fill-warning" aria-hidden="true" />
        <span>Uy tín người mua</span>
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Uy tín người mua — ${buyerName}`}
        maxWidth="lg"
      >
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : isError || !data ? (
          <ErrorState
            title="Không thể tải đánh giá người mua"
            message={
              error instanceof ApiError
                ? getErrorMessage(error.code, error.message)
                : getErrorMessage("INTERNAL_ERROR")
            }
            onRetry={() => void refetch()}
          />
        ) : (
          <div className="space-y-5">
            {/* Tổng quan sao */}
            <div className="flex flex-col gap-5 rounded-xl bg-surface-subtle p-4 sm:flex-row sm:items-center">
              <div className="flex flex-col items-center justify-center text-center sm:w-48 shrink-0 space-y-1">
                {totalRatings > 0 ? (
                  <>
                    <p className="text-h1 font-bold text-text tabular">
                      {data.ratingAvg.toFixed(1)}
                    </p>
                    <p className="text-caption text-text-secondary tabular whitespace-nowrap">
                      {totalRatings} lượt đánh giá từ người bán
                    </p>
                    <p className="text-caption text-text-tertiary tabular whitespace-nowrap">
                      Điểm trọng số: {data.weightedScore.toFixed(2)}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-small font-semibold text-text whitespace-nowrap">
                      Chưa có đánh giá
                    </p>
                    <p className="text-caption text-text-tertiary">
                      Điểm uy tín sẽ tính sau đơn hoàn tất
                    </p>
                  </>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                {STAR_LEVELS.map((star) => {
                  const count = data.ratingBreakdown[String(star)] ?? 0;
                  const pct =
                    totalRatings > 0
                      ? Math.round((count / totalRatings) * 100)
                      : 0;
                  return (
                    <div
                      key={star}
                      className="flex items-center gap-2.5 text-caption"
                    >
                      <span className="inline-flex w-10 shrink-0 items-center justify-end gap-0.5 font-medium text-text tabular whitespace-nowrap">
                        <span>{star}</span>
                        <Star
                          className="size-3 text-warning fill-warning shrink-0"
                          aria-hidden="true"
                        />
                      </span>
                      <div
                        className="h-2 min-w-24 flex-1 overflow-hidden rounded-full bg-border"
                        style={{ backgroundColor: "var(--color-border)" }}
                      >
                        <div
                          className="h-full rounded-full bg-warning"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: "var(--color-warning)",
                          }}
                        />
                      </div>
                      <span className="w-14 shrink-0 text-right text-text-secondary tabular whitespace-nowrap">
                        {count} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Danh sách nhận xét */}
            {reviews.length === 0 ? (
              <EmptyState
                icon={<MessageSquare className="size-7" aria-hidden="true" />}
                title="Chưa có đánh giá nào"
                description="Người mua này chưa nhận được đánh giá nào từ người bán."
              />
            ) : (
              <div className="space-y-3">
                <div className="divide-y divide-border-subtle rounded-xl border border-border-subtle">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="p-3.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-small font-semibold text-text">
                            {rev.reviewerName}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-caption font-medium text-text tabular">
                            <Star
                              className="size-3.5 text-warning fill-warning"
                              aria-hidden="true"
                            />
                            <span>{rev.rating}/5</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <time
                            dateTime={rev.createdAt}
                            className="text-caption text-text-tertiary tabular"
                          >
                            {formatDateTime(rev.createdAt)}
                          </time>
                          {isAuthenticated &&
                            !isAdmin &&
                            user?.id !== rev.reviewerId && (
                              <button
                                type="button"
                                onClick={() =>
                                  setReportTarget({
                                    id: rev.id,
                                    rating: rev.rating,
                                    reviewerName: rev.reviewerName,
                                    comment: rev.comment,
                                  })
                                }
                                aria-label="Báo cáo đánh giá này"
                                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-caption text-text-tertiary hover:bg-danger-bg hover:text-danger transition-colors focus-visible:outline-2 focus-visible:outline-focus"
                              >
                                <Flag className="size-3" aria-hidden="true" />
                                <span>Báo cáo</span>
                              </button>
                            )}
                        </div>
                      </div>
                      {rev.comment && (
                        <p className="text-small text-text-secondary whitespace-pre-line">
                          {rev.comment}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {data.reviews.totalPages > 1 && (
                  <Pagination
                    page={page}
                    totalPages={data.reviews.totalPages}
                    totalElements={data.reviews.totalElements}
                    pageSize={PAGE_SIZE}
                    onPageChange={setPage}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      <ReportModal
        open={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        reviewTarget={reportTarget ?? undefined}
      />
    </>
  );
}
