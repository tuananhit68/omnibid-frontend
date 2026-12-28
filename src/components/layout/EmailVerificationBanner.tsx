"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/lib/auth/session";
import { AlertTriangleIcon } from "../icons";

export function EmailVerificationBanner() {
  const pathname = usePathname();
  const { user, isAuthenticated, ready } = useSession();

  if (!ready || !isAuthenticated || !user || user.emailVerified !== false) {
    return null;
  }

  if (pathname === "/verify-email") {
    return null;
  }

  const verifyHref =
    pathname && pathname !== "/"
      ? `/verify-email?redirect=${encodeURIComponent(pathname)}`
      : "/verify-email";

  return (
    <div
      role="status"
      className="border-b border-warning-border bg-warning-bg text-warning-strong"
    >
      <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-2 px-4 py-2 text-caption md:px-6 lg:px-8">
        <div className="flex items-center gap-2 min-w-0">
          <AlertTriangleIcon className="size-4 shrink-0" />
          <span className="truncate sm:whitespace-normal">
            Email tài khoản chưa được xác minh. Xác minh email để đặt giá, đăng
            sản phẩm và tạo phiên đấu giá.
          </span>
        </div>
        <Link
          href={verifyHref}
          className="inline-flex h-7 shrink-0 items-center rounded-md border border-warning-border bg-surface px-2.5 text-caption font-semibold text-warning-strong hover:bg-surface-subtle transition-colors"
        >
          Xác minh email
        </Link>
      </div>
    </div>
  );
}
