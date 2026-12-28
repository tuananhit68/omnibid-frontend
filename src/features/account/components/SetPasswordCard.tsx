"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError } from "@/lib/api";
import { getErrorMessage } from "@/lib/errors";
import { Card } from "@/components/ui/Card";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { AlertCircleIcon, InfoIcon, LockIcon } from "@/components/icons";
import { PasswordStrengthMeter } from "@/features/auth/components";
import { setPasswordSchema, type SetPasswordFormValues } from "../schemas";
import { useSetPassword } from "../hooks";

const FIELDS = ["newPassword", "confirmPassword"] as const;

export function SetPasswordCard() {
  const toast = useToast();
  const setPasswordMutation = useSetPassword();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    reset,
    control,
    formState: { errors },
  } = useForm<SetPasswordFormValues>({
    resolver: zodResolver(setPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  const newPasswordValue = useWatch({ control, name: "newPassword" });

  const onSubmit = (values: SetPasswordFormValues) => {
    setServerError(null);

    setPasswordMutation.mutate(
      {
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      },
      {
        onSuccess: () => {
          reset();
          toast.success("Đặt mật khẩu thành công. Vui lòng đăng nhập lại.");
        },
        onError: (err) => {
          if (err instanceof ApiError) {
            if (err.code === "VALIDATION_ERROR" && err.fieldErrors) {
              let firstFocused = false;
              const unmapped: string[] = [];

              Object.entries(err.fieldErrors).forEach(([field, msg]) => {
                if ((FIELDS as readonly string[]).includes(field)) {
                  const key = field as keyof SetPasswordFormValues;
                  setError(key, { type: "server", message: msg });
                  if (!firstFocused) {
                    setFocus(key);
                    firstFocused = true;
                  }
                } else if (msg) {
                  unmapped.push(msg);
                }
              });

              if (unmapped.length > 0) {
                setServerError(unmapped.join(". "));
              } else if (!firstFocused) {
                setServerError(err.message);
              }
              return;
            }
            setServerError(err.message);
            return;
          }
          setServerError(getErrorMessage("INTERNAL_ERROR"));
        },
      }
    );
  };

  return (
    <Card>
      <div className="mb-5 space-y-1">
        <h2 className="text-h3 text-text">Đặt mật khẩu</h2>
        <p className="text-small text-text-secondary">
          Tài khoản của bạn hiện đăng nhập qua Google và chưa có mật khẩu riêng.
          Đặt mật khẩu để có thể đăng nhập thêm bằng email và mật khẩu.
        </p>
      </div>

      <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-info-border bg-info-bg p-3 text-small text-info">
        <InfoIcon className="size-5 shrink-0 mt-0.5" />
        <span>
          Sau khi đặt mật khẩu, mọi phiên đăng nhập hiện tại sẽ kết thúc để đảm
          bảo an toàn và bạn cần đăng nhập lại (bằng Google hoặc email + mật
          khẩu mới).
        </span>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-bg p-3 text-small text-danger"
        >
          <AlertCircleIcon className="size-5 shrink-0 mt-0.5" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <PasswordInput
            label="Mật khẩu mới"
            required
            autoComplete="new-password"
            placeholder="Nhập mật khẩu mới"
            hint="Tối thiểu 8 ký tự, có chữ hoa, chữ thường và chữ số"
            leftIcon={<LockIcon />}
            error={errors.newPassword?.message}
            {...register("newPassword")}
          />
          <PasswordStrengthMeter password={newPasswordValue ?? ""} />
        </div>

        <PasswordInput
          label="Nhập lại mật khẩu mới"
          required
          autoComplete="new-password"
          placeholder="Nhập lại mật khẩu mới"
          leftIcon={<LockIcon />}
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={setPasswordMutation.isPending}
          >
            Đặt mật khẩu
          </Button>
        </div>
      </form>
    </Card>
  );
}
