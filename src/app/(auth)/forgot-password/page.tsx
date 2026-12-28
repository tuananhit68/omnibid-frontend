import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Skeleton } from "@/components/ui/Skeleton";
import { ForgotPasswordClient } from "@/features/auth/components/ForgotPasswordClient";

export const metadata: Metadata = {
  title: "Quên mật khẩu | OmniBid",
  description:
    "Khôi phục mật khẩu tài khoản OmniBid bằng mã xác minh 6 chữ số gửi qua email.",
};

function ForgotPasswordFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-11 w-full rounded-md" />
      <Skeleton className="h-11 w-full rounded-md" />
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      maxWidth="md"
      title="Quên mật khẩu"
      subtitle="Nhập email tài khoản để nhận mã xác minh 6 chữ số và đặt lại mật khẩu mới"
    >
      <Suspense fallback={<ForgotPasswordFallback />}>
        <ForgotPasswordClient />
      </Suspense>
    </AuthLayout>
  );
}
