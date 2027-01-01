"use client";

import { ErrorState } from "@/components/ui/ErrorState";

export default function ShopDetailError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="Không thể tải thông tin cửa hàng"
      message="Đã xảy ra lỗi khi tải gian hàng. Vui lòng thử lại."
      onRetry={reset}
    />
  );
}
