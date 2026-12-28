"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError } from "@/lib/api";
import { getErrorMessage } from "@/lib/errors";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { OtpCodeInput } from "@/components/ui/OtpCodeInput";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  InfoIcon,
  LockIcon,
  MailIcon,
} from "@/components/icons";
import {
  forgotPasswordEmailSchema,
  resetPasswordSchema,
  type ForgotPasswordEmailValues,
  type ResetPasswordFormValues,
} from "../schemas";
import { useForgotPassword, useResetPassword } from "../hooks";
import { PasswordStrengthMeter } from "./PasswordStrengthMeter";

const DEFAULT_RESEND_COOLDOWN_SEC = 60;

function extractRetryAfterSeconds(error: ApiError): number {
  const raw = error.details?.retryAfterSeconds;
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return Math.ceil(raw);
  }
  return DEFAULT_RESEND_COOLDOWN_SEC;
}

export function ForgotPasswordClient() {
  const router = useRouter();
  const toast = useToast();
  const forgotMutation = useForgotPassword();
  const resetMutation = useResetPassword();

  const [step, setStep] = useState<1 | 2>(1);
  const [targetEmail, setTargetEmail] = useState("");
  const [cooldownSec, setCooldownSec] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);
  const [neutralNotice, setNeutralNotice] = useState<string | null>(null);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  const emailForm = useForm<ForgotPasswordEmailValues>({
    resolver: zodResolver(forgotPasswordEmailSchema),
    defaultValues: { email: "" },
  });

  const resetForm = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      code: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const newPasswordValue = useWatch({
    control: resetForm.control,
    name: "newPassword",
  });

  const handleRequestOtp = (values: ForgotPasswordEmailValues) => {
    const email = values.email.trim();
    setServerError(null);

    forgotMutation.mutate(
      { email },
      {
        onSuccess: () => {
          setTargetEmail(email);
          setStep(2);
          setCooldownSec(DEFAULT_RESEND_COOLDOWN_SEC);
          setNeutralNotice(
            "Nếu email tồn tại trong hệ thống, mã xác minh 6 chữ số đã được gửi tới hộp thư của bạn."
          );
        },
        onError: (err) => {
          if (err instanceof ApiError) {
            if (err.code === "TOO_MANY_REQUESTS") {
              const sec = extractRetryAfterSeconds(err);
              setCooldownSec(sec);
              setServerError(
                `Bạn đã gửi yêu cầu quá nhiều lần. Vui lòng thử lại sau ${sec} giây.`
              );
              return;
            }
            if (err.code === "VALIDATION_ERROR" && err.fieldErrors?.email) {
              emailForm.setError("email", {
                type: "server",
                message: err.fieldErrors.email,
              });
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

  const handleResendOtp = () => {
    if (!targetEmail || cooldownSec > 0 || forgotMutation.isPending) return;
    setServerError(null);

    forgotMutation.mutate(
      { email: targetEmail },
      {
        onSuccess: () => {
          setCooldownSec(DEFAULT_RESEND_COOLDOWN_SEC);
          setNeutralNotice(
            "Nếu email tồn tại trong hệ thống, mã xác minh mới đã được gửi tới hộp thư của bạn."
          );
        },
        onError: (err) => {
          if (err instanceof ApiError && err.code === "TOO_MANY_REQUESTS") {
            const sec = extractRetryAfterSeconds(err);
            setCooldownSec(sec);
            setServerError(
              `Vui lòng chờ ${sec} giây trước khi yêu cầu gửi lại mã mới.`
            );
            return;
          }
          setServerError(
            err instanceof ApiError
              ? err.message
              : getErrorMessage("INTERNAL_ERROR")
          );
        },
      }
    );
  };

  const handleResetPassword = (values: ResetPasswordFormValues) => {
    setServerError(null);

    resetMutation.mutate(
      {
        email: targetEmail,
        code: values.code.trim(),
        newPassword: values.newPassword,
      },
      {
        onSuccess: () => {
          toast.success("Đặt lại mật khẩu thành công.");
          const params = new URLSearchParams({
            "password-reset": "1",
            email: targetEmail,
          });
          router.push(`/login?${params.toString()}`);
          router.refresh();
        },
        onError: (err) => {
          if (err instanceof ApiError) {
            if (err.code === "VALIDATION_ERROR" && err.fieldErrors) {
              const fields = ["code", "newPassword", "confirmPassword"] as const;
              let mapped = false;
              for (const field of fields) {
                const msg = err.fieldErrors[field];
                if (msg) {
                  resetForm.setError(field, { type: "server", message: msg });
                  mapped = true;
                }
              }
              if (!mapped) {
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

  if (step === 1) {
    return (
      <form
        onSubmit={emailForm.handleSubmit(handleRequestOtp)}
        noValidate
        className="space-y-5"
      >
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-bg p-3.5 text-small text-danger"
          >
            <AlertCircleIcon className="mt-0.5 size-5 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <Input
          label="Email tài khoản"
          type="email"
          required
          autoComplete="email"
          placeholder="Nhập email đã đăng ký"
          leftIcon={<MailIcon />}
          error={emailForm.formState.errors.email?.message}
          {...emailForm.register("email")}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={forgotMutation.isPending}
          disabled={forgotMutation.isPending || cooldownSec > 0}
          rightIcon={<ArrowRightIcon className="size-4" />}
          className="w-full"
        >
          {cooldownSec > 0
            ? `Thử lại sau ${cooldownSec}s`
            : "Gửi mã xác minh"}
        </Button>

        <p className="pt-1 text-center text-small text-text-secondary">
          Nhớ lại mật khẩu?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary-600 hover:underline"
          >
            Quay lại đăng nhập
          </Link>
        </p>
      </form>
    );
  }

  return (
    <form
      onSubmit={resetForm.handleSubmit(handleResetPassword)}
      noValidate
      className="space-y-5"
    >
      {neutralNotice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-info-border bg-info-bg p-3.5 text-small text-info"
        >
          <InfoIcon className="mt-0.5 size-5 shrink-0" />
          <span>{neutralNotice}</span>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-bg p-3.5 text-small text-danger"
        >
          <AlertCircleIcon className="mt-0.5 size-5 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-small">
        <span className="truncate text-text-secondary">
          Email: <span className="font-semibold text-text">{targetEmail}</span>
        </span>
        <button
          type="button"
          onClick={() => {
            setStep(1);
            setServerError(null);
            resetForm.reset();
          }}
          className="shrink-0 text-caption font-semibold text-primary-600 hover:underline"
        >
          Đổi email
        </button>
      </div>

      <Controller
        control={resetForm.control}
        name="code"
        render={({ field }) => (
          <OtpCodeInput
            label="Mã xác minh 6 chữ số"
            value={field.value}
            onChange={field.onChange}
            error={resetForm.formState.errors.code?.message}
            disabled={resetMutation.isPending}
            autoFocus
          />
        )}
      />

      <div className="space-y-4">
        <div>
          <PasswordInput
            label="Mật khẩu mới"
            required
            autoComplete="new-password"
            placeholder="Nhập mật khẩu mới"
            hint="Tối thiểu 8 ký tự, có chữ hoa, chữ thường và chữ số"
            leftIcon={<LockIcon />}
            error={resetForm.formState.errors.newPassword?.message}
            {...resetForm.register("newPassword")}
          />
          <PasswordStrengthMeter password={newPasswordValue ?? ""} />
        </div>

        <PasswordInput
          label="Nhập lại mật khẩu mới"
          required
          autoComplete="new-password"
          placeholder="Nhập lại mật khẩu mới"
          leftIcon={<LockIcon />}
          error={resetForm.formState.errors.confirmPassword?.message}
          {...resetForm.register("confirmPassword")}
        />
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        loading={resetMutation.isPending}
        disabled={resetMutation.isPending}
        className="w-full"
      >
        Đặt lại mật khẩu
      </Button>

      <div className="flex flex-col items-center gap-2 pt-1">
        <Button
          type="button"
          variant="ghost"
          size="md"
          loading={forgotMutation.isPending}
          disabled={cooldownSec > 0 || forgotMutation.isPending}
          onClick={handleResendOtp}
        >
          {cooldownSec > 0
            ? `Gửi lại mã sau ${cooldownSec}s`
            : "Gửi lại mã xác minh"}
        </Button>

        <Link
          href="/login"
          className="text-small font-medium text-text-secondary hover:text-primary-600 hover:underline"
        >
          Quay lại đăng nhập
        </Link>
      </div>
    </form>
  );
}
