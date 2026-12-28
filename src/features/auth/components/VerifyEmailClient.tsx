"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ApiError } from "@/lib/api";
import { getErrorMessage } from "@/lib/errors";
import { useSession } from "@/lib/auth/session";
import { Button, getButtonClassName } from "@/components/ui/Button";
import { OtpCodeInput } from "@/components/ui/OtpCodeInput";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  MailIcon,
} from "@/components/icons";
import { OTP_REGEX } from "../schemas";
import { useResendVerifyEmail, useVerifyEmail } from "../hooks";

const DEFAULT_RESEND_COOLDOWN_SEC = 60;

function extractRetryAfterSeconds(error: ApiError): number {
  const raw = error.details?.retryAfterSeconds;
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return Math.ceil(raw);
  }
  return DEFAULT_RESEND_COOLDOWN_SEC;
}

function resolveSafeRedirect(redirectParam: string | null): string {
  if (!redirectParam) return "/";
  const trimmed = redirectParam.trim();
  if (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.startsWith("/login") &&
    !trimmed.startsWith("/register") &&
    !trimmed.startsWith("/verify-email")
  ) {
    return trimmed;
  }
  return "/";
}

export function VerifyEmailClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { user, isAuthenticated, isAdmin, ready } = useSession();

  const verifyMutation = useVerifyEmail();
  const resendMutation = useResendVerifyEmail();

  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);

  const redirectParam = searchParams.get("redirect");

  useEffect(() => {
    if (ready && !isAuthenticated) {
      const next = redirectParam
        ? `/verify-email?redirect=${encodeURIComponent(redirectParam)}`
        : "/verify-email";
      router.replace(`/login?redirect=${encodeURIComponent(next)}`);
    }
  }, [ready, isAuthenticated, redirectParam, router]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  if (!ready || !isAuthenticated || !user) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-12 w-full rounded-md" />
        <Skeleton className="h-11 w-full rounded-md" />
      </div>
    );
  }

  if (user.emailVerified === true) {
    const profileHref = isAdmin ? "/admin/profile" : "/me/profile";
    return (
      <div className="space-y-5">
        <div
          role="status"
          className="flex items-start gap-3 rounded-lg border border-success-border bg-success-bg p-4 text-small text-success-strong"
        >
          <CheckCircleIcon className="mt-0.5 size-5 shrink-0" />
          <div className="space-y-1">
            <p className="font-semibold">Email đã được xác minh</p>
            <p>
              Địa chỉ <span className="font-medium">{user.email}</span> đã hoàn
              tất xác minh. Bạn có thể sử dụng đầy đủ các tính năng đấu giá trên
              OmniBid.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            href="/"
            className={getButtonClassName({
              variant: "primary",
              size: "lg",
              className: "flex-1",
            })}
          >
            Về trang chủ
          </Link>
          <Link
            href={profileHref}
            className={getButtonClassName({
              variant: "secondary",
              size: "lg",
              className: "flex-1",
            })}
          >
            Xem hồ sơ
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setCodeError(null);
    setServerError(null);

    const trimmed = code.trim();
    if (!OTP_REGEX.test(trimmed)) {
      setCodeError("Vui lòng nhập đủ 6 chữ số mã xác minh.");
      return;
    }

    verifyMutation.mutate(
      { code: trimmed },
      {
        onSuccess: () => {
          toast.success("Xác minh email thành công.");
          router.push(resolveSafeRedirect(redirectParam));
          router.refresh();
        },
        onError: (err) => {
          if (err instanceof ApiError) {
            if (err.code === "EMAIL_ALREADY_VERIFIED") {
              toast.info(err.message);
              router.push(resolveSafeRedirect(redirectParam));
              return;
            }
            if (err.code === "TOO_MANY_REQUESTS") {
              const sec = extractRetryAfterSeconds(err);
              setServerError(
                `Bạn đã thao tác quá nhiều lần. Vui lòng thử lại sau ${sec} giây.`
              );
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

  const handleResend = () => {
    if (cooldownSec > 0 || resendMutation.isPending) return;
    setServerError(null);
    setInfoNotice(null);

    resendMutation.mutate(undefined, {
      onSuccess: () => {
        setCooldownSec(DEFAULT_RESEND_COOLDOWN_SEC);
        setInfoNotice(
          `Đã gửi lại mã xác minh 6 chữ số tới ${user.email}. Vui lòng kiểm tra hộp thư (kể cả mục Thư rác).`
        );
      },
      onError: (err) => {
        if (err instanceof ApiError) {
          if (err.code === "TOO_MANY_REQUESTS") {
            const sec = extractRetryAfterSeconds(err);
            setCooldownSec(sec);
            setServerError(
              `Vui lòng chờ ${sec} giây trước khi yêu cầu gửi lại mã mới.`
            );
            return;
          }
          setServerError(err.message);
          return;
        }
        setServerError(getErrorMessage("INTERNAL_ERROR"));
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="flex items-start gap-2.5 rounded-lg border border-border-brand bg-surface-subtle p-3.5 text-small text-text-secondary">
        <MailIcon className="mt-0.5 size-5 shrink-0 text-primary-600" />
        <span>
          Nhập mã xác minh gồm 6 chữ số đã được gửi tới{" "}
          <span className="font-semibold text-text">{user.email}</span>. Nếu
          chưa thấy email, hãy kiểm tra thêm mục Thư rác (Spam) hoặc Quảng cáo.
        </span>
      </div>

      {infoNotice && !serverError && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-info-border bg-info-bg p-3.5 text-small text-info"
        >
          <CheckCircleIcon className="mt-0.5 size-5 shrink-0" />
          <span>{infoNotice}</span>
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

      <OtpCodeInput
        label="Mã xác minh 6 chữ số"
        value={code}
        onChange={(next) => {
          setCode(next);
          if (codeError) setCodeError(null);
        }}
        error={codeError ?? undefined}
        disabled={verifyMutation.isPending}
        autoFocus
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        loading={verifyMutation.isPending}
        disabled={verifyMutation.isPending || code.length < 6}
        className="w-full"
      >
        Xác minh email
      </Button>

      <div className="flex flex-col items-center gap-3 pt-1">
        <Button
          type="button"
          variant="ghost"
          size="md"
          loading={resendMutation.isPending}
          disabled={cooldownSec > 0 || resendMutation.isPending}
          onClick={handleResend}
        >
          {cooldownSec > 0
            ? `Gửi lại mã sau ${cooldownSec}s`
            : "Gửi lại mã xác minh"}
        </Button>

        <Link
          href="/"
          className="text-small font-medium text-text-secondary hover:text-primary-600 hover:underline"
        >
          Để sau — Xem đấu giá
        </Link>
      </div>
    </form>
  );
}
