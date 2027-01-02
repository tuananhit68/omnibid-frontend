import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/Skeleton";
import { AdminShopsClient } from "@/features/admin/shops";

export const metadata: Metadata = {
  title: "Quản lý cửa hàng | OmniBid",
  description: "Giám sát, xem chi tiết và tạm khóa hoặc mở lại cửa hàng người bán.",
};

export default function AdminShopsPage() {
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
      <AdminShopsClient />
    </Suspense>
  );
}
