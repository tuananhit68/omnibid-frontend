"use client";

import { useState } from "react";
import { Flag, Pencil, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { ReportModal } from "@/features/report/components";
import type { ReviewItem } from "@/lib/api/contract";
import { ApiError } from "@/lib/api/types";
import { useSession } from "@/lib/auth/session";
import { getErrorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import {
  useCreateOrderReview,
  useOrderReviews,
  useUpdateReview,
} from "../hooks";
import { canEditReview } from "../review-utils";
import { ReviewForm } from "./ReviewForm";

export interface OrderReviewsCardProps {
  orderId: number;
  isBuyer: boolean;
}

function StaticStars({ rating }: { rating: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} trên 5 sao`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={
            i < rating
              ? "size-4 text-warning fill-warning"
              : "size-4 text-border-strong"
          }
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

function ReviewDisplayBox({
  heading,
  review,
  action,
  footerNote,
}: {
  heading: string;
  review: ReviewItem;
  action?: React.ReactNode;
  footerNote?: string;
}) {
  return (
    <div className="rounded-lg border border-border-subtle bg-surface-subtle p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-small font-semibold text-text">{heading}</span>
          <StaticStars rating={review.rating} />
        </div>
        {action}
      </div>

      {review.isHidden ? (
        <p className="text-small text-text-tertiary italic">
          Đánh giá này đã bị quản trị viên ẩn do vi phạm quy định.
        </p>
      ) : review.comment ? (
        <p className="text-small text-text-secondary whitespace-pre-line">
          {review.comment}
        </p>
      ) : (
        <p className="text-caption text-text-tertiary italic">
          Không có nhận xét kèm theo.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-text-tertiary tabular">
        <span>
          Gửi lúc {formatDateTime(review.createdAt)}
          {review.editedAt
            ? ` · Đã chỉnh sửa lúc ${formatDateTime(review.editedAt)}`
            : ""}
        </span>
        {footerNote && <span>{footerNote}</span>}
      </div>
    </div>
  );
}

export function OrderReviewsCard({ orderId, isBuyer }: OrderReviewsCardProps) {
  const toast = useToast();
  const { user, isAdmin } = useSession();
  const [editing, setEditing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useOrderReviews(
    orderId,
    true
  );
  const createMutation = useCreateOrderReview(orderId);
  const updateMutation = useUpdateReview(orderId);

  const counterpartyRoleLabel = isBuyer ? "người bán" : "người mua";

  if (isLoading) {
    return (
      <Card className="p-5 md:p-6 space-y-4">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-28 w-full rounded-lg" />
      </Card>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        title="Không thể tải đánh giá đơn hàng"
        message={
          error instanceof ApiError
            ? getErrorMessage(error.code, error.message)
            : getErrorMessage("INTERNAL_ERROR")
        }
        onRetry={() => void refetch()}
      />
    );
  }

  const myReview = data.myReview;
  const counterpartyReview = data.counterpartyReview;
  const editable = canEditReview(myReview);

  const handleCreate = (values: { rating: number; comment: string | null }) => {
    setFormError(null);
    createMutation.mutate(values, {
      onSuccess: () => {
        toast.success("Cảm ơn bạn đã gửi đánh giá giao dịch.");
      },
      onError: (err) => {
        const msg =
          err instanceof ApiError
            ? getErrorMessage(err.code, err.message)
            : getErrorMessage("INTERNAL_ERROR");
        setFormError(msg);
      },
    });
  };

  const handleUpdate = (values: { rating: number; comment: string | null }) => {
    if (!myReview) return;
    setFormError(null);
    updateMutation.mutate(
      { reviewId: myReview.id, payload: values },
      {
        onSuccess: () => {
          setEditing(false);
          toast.success("Đã cập nhật đánh giá của bạn.");
        },
        onError: (err) => {
          const msg =
            err instanceof ApiError
              ? getErrorMessage(err.code, err.message)
              : getErrorMessage("INTERNAL_ERROR");
          setFormError(msg);
        },
      }
    );
  };

  return (
    <Card id="order-reviews" className="p-5 md:p-6 space-y-5 scroll-mt-20">
      <div className="space-y-1 border-b border-border-subtle pb-3">
        <h2 className="text-h3 text-text">Đánh giá giao dịch</h2>
        <p className="text-small text-text-secondary">
          Đánh giá công bằng giúp xây dựng cộng đồng đấu giá uy tín giữa người mua và người bán.
        </p>
      </div>

      {/* Đánh giá của bạn */}
      {myReview ? (
        editing ? (
          <div className="space-y-3 rounded-lg border border-border-brand p-4">
            <p className="text-small font-semibold text-text">
              Chỉnh sửa đánh giá của bạn (chỉ được sửa 1 lần)
            </p>
            <ReviewForm
              initialRating={myReview.rating}
              initialComment={myReview.comment ?? ""}
              submitLabel="Lưu chỉnh sửa"
              loading={updateMutation.isPending}
              errorMessage={formError}
              onSubmit={handleUpdate}
              onCancel={() => {
                setEditing(false);
                setFormError(null);
              }}
            />
          </div>
        ) : (
          <ReviewDisplayBox
            heading="Đánh giá của bạn"
            review={myReview}
            action={
              editable ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<Pencil className="size-3.5" aria-hidden="true" />}
                  onClick={() => {
                    setFormError(null);
                    setEditing(true);
                  }}
                >
                  Chỉnh sửa
                </Button>
              ) : undefined
            }
            footerNote={
              editable
                ? "Được chỉnh sửa tối đa 1 lần trong 7 ngày"
                : undefined
            }
          />
        )
      ) : data.canReview ? (
        <div className="space-y-3">
          <p className="text-small font-semibold text-text">
            Đánh giá {counterpartyRoleLabel}
          </p>
          <ReviewForm
            submitLabel="Gửi đánh giá"
            loading={createMutation.isPending}
            errorMessage={formError}
            onSubmit={handleCreate}
          />
        </div>
      ) : (
        <p className="text-small text-text-tertiary">
          Bạn chưa gửi đánh giá cho đơn hàng này.
        </p>
      )}

      {/* Đánh giá từ đối tác */}
      <div className="border-t border-border-subtle pt-4">
        {counterpartyReview ? (
          <ReviewDisplayBox
            heading={`Đánh giá từ ${counterpartyRoleLabel}`}
            review={counterpartyReview}
            action={
              !isAdmin &&
              !counterpartyReview.isHidden &&
              user?.id !== counterpartyReview.reviewerId ? (
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-caption text-text-tertiary hover:bg-danger-bg hover:text-danger transition-colors focus-visible:outline-2 focus-visible:outline-focus"
                >
                  <Flag className="size-3" aria-hidden="true" />
                  <span>Báo cáo</span>
                </button>
              ) : undefined
            }
          />
        ) : (
          <p className="text-small text-text-tertiary">
            {isBuyer
              ? "Người bán chưa gửi đánh giá cho đơn hàng này."
              : "Người mua chưa gửi đánh giá cho đơn hàng này."}
          </p>
        )}
      </div>

      {counterpartyReview && !counterpartyReview.isHidden && (
        <ReportModal
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          reviewTarget={{
            id: counterpartyReview.id,
            rating: counterpartyReview.rating,
            reviewerName: counterpartyReview.reviewerName,
            comment: counterpartyReview.comment,
          }}
        />
      )}
    </Card>
  );
}
