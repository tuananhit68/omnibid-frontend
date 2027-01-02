import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/Skeleton";
import { AdminAuditLogsClient } from "@/features/admin/audit-logs";

export const metadata: Metadata = {
  title: "Nhật ký hệ thống | OmniBid",
  description: "Tra cứu lịch sử thao tác quản trị và xuất báo cáo CSV.",
};

export default function AdminAuditLogsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      }
    >
      <AdminAuditLogsClient />
    </Suspense>
  );
}
