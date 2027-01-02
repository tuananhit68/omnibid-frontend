"use client";

import { ErrorState } from "@/components/ui/ErrorState";

export default function AdminShopsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="Không tải được trang quản lý cửa hàng"
      message="Đã xảy ra lỗi khi tải danh sách cửa hàng. Vui lòng thử lại."
      onRetry={reset}
    />
  );
}
