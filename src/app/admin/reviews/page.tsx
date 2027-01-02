import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/Skeleton";
import { AdminReviewsClient } from "@/features/admin/reviews";

export const metadata: Metadata = {
  title: "Quản lý đánh giá | OmniBid",
  description: "Kiểm duyệt, ẩn hoặc khôi phục đánh giá giao dịch và đồng bộ điểm uy tín.",
};

export default function AdminReviewsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      }
    >
      <AdminReviewsClient />
    </Suspense>
  );
}
