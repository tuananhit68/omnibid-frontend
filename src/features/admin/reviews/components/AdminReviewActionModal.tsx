"use client";

import { useState } from "react";
import { AlertCircle, Eye, EyeOff, Info } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { isApiError } from "@/lib/api/types";
import { getErrorMessage } from "@/lib/errors";
import { formatDisplayCode } from "@/lib/format";
import {
  adminModerationReasonSchema,
  MODERATION_REASON_MAX,
} from "../../reports/schemas";
import { useHideAdminReview, useRestoreAdminReview } from "../hooks";

export interface AdminReviewActionTarget {
  id: number;
  orderId: number;
  rating: number;
  reviewerName?: string | null;
  mode: "hide" | "restore";
}

export interface AdminReviewActionModalProps {
  target: AdminReviewActionTarget | null;
  onClose: () => void;
}

export function AdminReviewActionModal({
  target,
  onClose,
}: AdminReviewActionModalProps) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const hideMutation = useHideAdminReview();
  const restoreMutation = useRestoreAdminReview();
  const isPending = hideMutation.isPending || restoreMutation.isPending;
  const isHide = target?.mode === "hide";

  const handleClose = () => {
    if (isPending) return;
    setText("");
    setFieldError(null);
    setFormError(null);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    setFieldError(null);
    setFormError(null);

    if (isHide) {
      const parsed = adminModerationReasonSchema.safeParse(text);
      if (!parsed.success) {
        setFieldError(
          parsed.error.issues[0]?.message ?? "Lý do ẩn đánh giá không hợp lệ."
        );
        return;
      }

      hideMutation.mutate(
        { reviewId: target.id, reason: parsed.data },
        {
          onSuccess: () => {
            toast.success(
              `Đã ẩn đánh giá #${target.id} và cập nhật lại điểm uy tín.`
            );
            handleClose();
          },
          onError: (err) => {
            if (isApiError(err)) {
              if (err.fieldErrors?.reason) {
                setFieldError(err.fieldErrors.reason);
                return;
              }
              setFormError(getErrorMessage(err.code, err.message));
              return;
            }
            setFormError("Không thể ẩn đánh giá. Vui lòng thử lại.");
          },
        }
      );
      return;
    }

    const trimmedNote = text.trim();
    if (trimmedNote.length > MODERATION_REASON_MAX) {
      setFieldError(`Ghi chú tối đa ${MODERATION_REASON_MAX} ký tự.`);
      return;
    }

    restoreMutation.mutate(
      { reviewId: target.id, note: trimmedNote || undefined },
      {
        onSuccess: () => {
          toast.success(
            `Đã khôi phục đánh giá #${target.id} và cập nhật lại điểm uy tín.`
          );
          handleClose();
        },
        onError: (err) => {
          if (isApiError(err)) {
            if (err.fieldErrors?.note) {
              setFieldError(err.fieldErrors.note);
              return;
            }
            setFormError(getErrorMessage(err.code, err.message));
            return;
          }
          setFormError("Không thể khôi phục đánh giá. Vui lòng thử lại.");
        },
      }
    );
  };

  return (
    <Modal
      open={target !== null}
      onClose={handleClose}
      title={
        isHide
          ? `Ẩn đánh giá #${target?.id ?? ""}`
          : `Khôi phục đánh giá #${target?.id ?? ""}`
      }
      description={
        target
          ? `Đơn ${formatDisplayCode("ORD", target.orderId)} · ${target.rating}/5 sao${target.reviewerName ? ` · ${target.reviewerName}` : ""}`
          : undefined
      }
      icon={
        isHide ? (
          <EyeOff className="text-danger" aria-hidden="true" />
        ) : (
          <Eye className="text-success-strong" aria-hidden="true" />
        )
      }
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-small text-danger-strong"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{formError}</span>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-lg border border-info-border bg-info-bg/50 px-3.5 py-2.5 text-caption text-info">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            {isHide
              ? "Đánh giá bị ẩn sẽ không còn hiển thị công khai và điểm uy tín của cửa hàng hoặc người mua sẽ tự động tính lại."
              : "Đánh giá sau khi khôi phục sẽ hiển thị công khai trở lại và hệ thống sẽ tự động tính lại điểm uy tín."}
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="admin-review-action-reason"
              className="text-small font-semibold text-text"
            >
              {isHide ? (
                <>
                  Lý do ẩn đánh giá <span className="text-danger">*</span>
                </>
              ) : (
                "Ghi chú khôi phục (tùy chọn)"
              )}
            </label>
            <span className="text-caption text-text-tertiary tabular">
              {text.length} / {MODERATION_REASON_MAX}
            </span>
          </div>
          <Textarea
            id="admin-review-action-reason"
            rows={4}
            maxLength={MODERATION_REASON_MAX}
            value={text}
            disabled={isPending}
            onChange={(e) => {
              setText(e.target.value);
              if (fieldError) setFieldError(null);
            }}
            placeholder={
              isHide
                ? "Nhập lý do vi phạm (tối thiểu 5 ký tự)..."
                : "Nhập ghi chú nội bộ nếu cần..."
            }
            error={fieldError ?? undefined}
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={isPending}
            onClick={handleClose}
          >
            Hủy
          </Button>
          <Button
            type="submit"
            variant={isHide ? "danger-soft" : "primary"}
            size="md"
            loading={isPending}
          >
            {isHide ? "Xác nhận ẩn" : "Xác nhận khôi phục"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
