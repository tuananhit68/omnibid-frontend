import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/Skeleton";
import { AdminAnomaliesClient } from "@/features/admin/anomalies";

export const metadata: Metadata = {
  title: "Phiên bất thường | OmniBid",
  description: "Giám sát các phiên đấu giá có tín hiệu hành vi bất thường cần rà soát.",
};

export default function AdminAnomaliesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      }
    >
      <AdminAnomaliesClient />
    </Suspense>
  );
}
