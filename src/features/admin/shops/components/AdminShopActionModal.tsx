"use client";

import { useState } from "react";
import { AlertCircle, Info, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { isApiError } from "@/lib/api/types";
import { getErrorMessage } from "@/lib/errors";
import {
  adminModerationReasonSchema,
  MODERATION_REASON_MAX,
} from "../../reports/schemas";
import { useDeactivateAdminShop, useReactivateAdminShop } from "../hooks";

export interface AdminShopActionTarget {
  id: number;
  shopName: string;
  slug: string;
  mode: "deactivate" | "reactivate";
}

export interface AdminShopActionModalProps {
  target: AdminShopActionTarget | null;
  onClose: () => void;
}

export function AdminShopActionModal({
  target,
  onClose,
}: AdminShopActionModalProps) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const deactivateMutation = useDeactivateAdminShop();
  const reactivateMutation = useReactivateAdminShop();
  const isPending =
    deactivateMutation.isPending || reactivateMutation.isPending;

  const isDeactivate = target?.mode === "deactivate";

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

    if (isDeactivate) {
      const parsed = adminModerationReasonSchema.safeParse(text);
      if (!parsed.success) {
        setFieldError(
          parsed.error.issues[0]?.message ?? "Lý do không hợp lệ."
        );
        return;
      }

      deactivateMutation.mutate(
        { shopId: target.id, reason: parsed.data },
        {
          onSuccess: () => {
            toast.success(`Đã tạm khóa cửa hàng "${target.shopName}".`);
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
            setFormError("Không thể tạm khóa cửa hàng. Vui lòng thử lại.");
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

    reactivateMutation.mutate(
      { shopId: target.id, note: trimmedNote || undefined },
      {
        onSuccess: () => {
          toast.success(`Đã mở lại cửa hàng "${target.shopName}".`);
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
          setFormError("Không thể mở lại cửa hàng. Vui lòng thử lại.");
        },
      }
    );
  };

  return (
    <Modal
      open={target !== null}
      onClose={handleClose}
      title={
        isDeactivate
          ? `Tạm khóa cửa hàng "${target?.shopName ?? ""}"`
          : `Mở lại cửa hàng "${target?.shopName ?? ""}"`
      }
      description={
        target ? `Đường dẫn: @${target.slug} · Mã shop #${target.id}` : undefined
      }
      icon={
        isDeactivate ? (
          <ShieldAlert className="text-danger" aria-hidden="true" />
        ) : (
          <ShieldCheck className="text-success-strong" aria-hidden="true" />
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

        {isDeactivate && (
          <div className="flex items-start gap-2 rounded-lg border border-warning-border bg-warning-subtle-bg px-3.5 py-2.5 text-caption text-warning-strong">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Chỉ ẩn trang cửa hàng công khai, không tự động hủy các phiên đang
              diễn ra. Chủ cửa hàng sẽ nhận thông báo kèm lý do.
            </span>
          </div>
        )}

        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="admin-shop-action-reason"
              className="text-small font-semibold text-text"
            >
              {isDeactivate ? (
                <>
                  Lý do tạm khóa <span className="text-danger">*</span>
                </>
              ) : (
                "Ghi chú mở lại (tùy chọn)"
              )}
            </label>
            <span className="text-caption text-text-tertiary tabular">
              {text.length} / {MODERATION_REASON_MAX}
            </span>
          </div>
          <Textarea
            id="admin-shop-action-reason"
            rows={4}
            maxLength={MODERATION_REASON_MAX}
            value={text}
            disabled={isPending}
            onChange={(e) => {
              setText(e.target.value);
              if (fieldError) setFieldError(null);
            }}
            placeholder={
              isDeactivate
                ? "Nhập lý do cụ thể (tối thiểu 5 ký tự)..."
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
            variant={isDeactivate ? "danger-soft" : "primary"}
            size="md"
            loading={isPending}
          >
            {isDeactivate ? "Xác nhận tạm khóa" : "Xác nhận mở lại"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
