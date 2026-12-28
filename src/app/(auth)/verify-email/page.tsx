import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Skeleton } from "@/components/ui/Skeleton";
import { VerifyEmailClient } from "@/features/auth/components/VerifyEmailClient";

export const metadata: Metadata = {
  title: "Xác minh email | OmniBid",
  description:
    "Nhập mã xác minh 6 chữ số để hoàn tất xác minh email tài khoản OmniBid.",
};

function VerifyEmailFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-14 w-full rounded-lg" />
      <Skeleton className="h-12 w-full rounded-md" />
      <Skeleton className="h-11 w-full rounded-md" />
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <AuthLayout
      maxWidth="md"
      title="Xác minh email"
      subtitle="Xác minh địa chỉ email để tham gia đặt giá, đăng sản phẩm và tạo phiên đấu giá"
    >
      <Suspense fallback={<VerifyEmailFallback />}>
        <VerifyEmailClient />
      </Suspense>
    </AuthLayout>
  );
}
