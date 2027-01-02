"use client";

import { ErrorState } from "@/components/ui/ErrorState";

export default function AdminAnomaliesError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="Không tải được trang giám sát phiên bất thường"
      message="Đã xảy ra lỗi khi tải dữ liệu giám sát. Vui lòng thử lại."
      onRetry={reset}
    />
  );
}
