"use client";

import { ErrorState } from "@/components/ui/ErrorState";

export default function MyWatchlistError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="Không thể tải danh sách theo dõi"
      message="Đã xảy ra lỗi khi tải các phiên đang theo dõi. Vui lòng thử lại."
      onRetry={reset}
    />
  );
}
