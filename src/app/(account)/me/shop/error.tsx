"use client";

import { ErrorState } from "@/components/ui/ErrorState";

export default function MyShopError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="Không thể tải trang cửa hàng của tôi"
      message="Đã xảy ra lỗi khi tải thông tin gian hàng. Vui lòng thử lại."
      onRetry={reset}
    />
  );
}
