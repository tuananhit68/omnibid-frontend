"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/cn";
import { getRatingLabel } from "../review-utils";

const MAX_COMMENT_LENGTH = 1000;
const STARS = [1, 2, 3, 4, 5] as const;

export interface ReviewFormProps {
  initialRating?: number;
  initialComment?: string;
  submitLabel: string;
  loading?: boolean;
  errorMessage?: string | null;
  onSubmit: (values: { rating: number; comment: string | null }) => void;
  onCancel?: () => void;
}

export function ReviewForm({
  initialRating = 5,
  initialComment = "",
  submitLabel,
  loading = false,
  errorMessage,
  onSubmit,
  onCancel,
}: ReviewFormProps) {
  const [rating, setRating] = useState(initialRating);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState(initialComment);
  const [localError, setLocalError] = useState<string | null>(null);

  const displayedRating = hoverRating ?? rating;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      setLocalError("Vui lòng chọn số sao từ 1 đến 5.");
      return;
    }
    if (comment.length > MAX_COMMENT_LENGTH) {
      setLocalError(`Nội dung đánh giá tối đa ${MAX_COMMENT_LENGTH} ký tự.`);
      return;
    }
    setLocalError(null);
    const trimmed = comment.trim();
    onSubmit({ rating, comment: trimmed.length > 0 ? trimmed : null });
  };

  const activeError = localError ?? errorMessage;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <span className="label block">Mức độ hài lòng *</span>
        <div
          role="radiogroup"
          aria-label="Chọn số sao đánh giá"
          className="flex flex-wrap items-center gap-1"
          onMouseLeave={() => setHoverRating(null)}
        >
          {STARS.map((value) => {
            const active = value <= displayedRating;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={rating === value}
                aria-label={`${value} sao - ${getRatingLabel(value)}`}
                onClick={() => {
                  setRating(value);
                  if (localError) setLocalError(null);
                }}
                onMouseEnter={() => setHoverRating(value)}
                onFocus={() => setHoverRating(value)}
                onBlur={() => setHoverRating(null)}
                className="inline-flex size-10 items-center justify-center rounded-md transition-colors hover:bg-warning-bg/60 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
              >
                <Star
                  className={cn(
                    "size-6 transition-colors",
                    active
                      ? "text-warning fill-warning"
                      : "text-border-strong"
                  )}
                  aria-hidden="true"
                />
              </button>
            );
          })}
          <span className="ml-2 text-small font-medium text-text">
            {getRatingLabel(displayedRating)}
          </span>
        </div>
      </div>

      <div className="space-y-1">
        <Textarea
          label="Nhận xét (không bắt buộc)"
          rows={3}
          maxLength={MAX_COMMENT_LENGTH}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Chia sẻ trải nghiệm giao dịch, đóng gói, thời gian thanh toán hoặc giao hàng…"
        />
        <p className="text-right text-caption text-text-tertiary tabular">
          {comment.length}/{MAX_COMMENT_LENGTH} ký tự
        </p>
      </div>

      {activeError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-small text-danger-strong"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{activeError}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {onCancel && (
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={onCancel}
            disabled={loading}
          >
            Hủy
          </Button>
        )}
        <Button type="submit" variant="primary" size="md" loading={loading}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
