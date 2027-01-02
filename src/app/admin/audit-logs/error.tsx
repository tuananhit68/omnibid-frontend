"use client";

import { ErrorState } from "@/components/ui/ErrorState";

export default function AdminAuditLogsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="Không tải được trang nhật ký hệ thống"
      message="Đã xảy ra lỗi khi tải nhật ký thao tác quản trị. Vui lòng thử lại."
      onRetry={reset}
    />
  );
}
