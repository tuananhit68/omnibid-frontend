"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api";
import { getErrorMessage } from "@/lib/errors";
import { useLogoutAll } from "@/features/auth/hooks";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { AlertCircleIcon, LogOutIcon } from "@/components/icons";

export function SessionSecurityCard() {
  const { logoutAll, isPending } = useLogoutAll();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleConfirmLogoutAll = async () => {
    setServerError(null);
    try {
      await logoutAll();
      setConfirmOpen(false);
    } catch (err) {
      setConfirmOpen(false);
      setServerError(
        err instanceof ApiError
          ? err.message
          : getErrorMessage("INTERNAL_ERROR")
      );
    }
  };

  return (
    <>
      <Card>
        <div className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-h3 text-text">Bảo mật phiên đăng nhập</h2>
            <p className="text-small text-text-secondary">
              Nếu bạn nghi ngờ tài khoản đang được mở ở thiết bị lạ, bạn có thể
              đăng xuất khỏi toàn bộ thiết bị cùng lúc. Các thiết bị đó sẽ cần
              đăng nhập lại.
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-bg p-3 text-small text-danger"
            >
              <AlertCircleIcon className="size-5 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <Button
              type="button"
              variant="danger-soft"
              size="md"
              leftIcon={<LogOutIcon className="size-4" />}
              loading={isPending}
              disabled={isPending}
              onClick={() => {
                setServerError(null);
                setConfirmOpen(true);
              }}
            >
              Đăng xuất khỏi mọi thiết bị
            </Button>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          if (!isPending) setConfirmOpen(false);
        }}
        onConfirm={() => {
          void handleConfirmLogoutAll();
        }}
        title="Đăng xuất khỏi mọi thiết bị"
        description="Mọi phiên đăng nhập của tài khoản trên tất cả trình duyệt và thiết bị (bao gồm cả thiết bị hiện tại) sẽ kết thúc ngay lập tức. Bạn sẽ cần đăng nhập lại để tiếp tục."
        confirmLabel="Đăng xuất khỏi mọi thiết bị"
        cancelLabel="Hủy"
        confirmVariant="danger-soft"
        tone="danger"
        loading={isPending}
      />
    </>
  );
}
