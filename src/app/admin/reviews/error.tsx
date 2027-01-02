"use client";

import { ErrorState } from "@/components/ui/ErrorState";

export default function AdminReviewsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="Không tải được trang quản lý đánh giá"
      message="Đã xảy ra lỗi khi tải danh sách đánh giá. Vui lòng thử lại."
      onRetry={reset}
    />
  );
}
