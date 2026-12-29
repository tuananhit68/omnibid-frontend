import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminUserDetailClient } from "@/features/admin/users";

export const metadata: Metadata = {
  title: "Chi tiết người dùng | Quản trị OmniBid",
  description: "Xem thông tin tài khoản và lịch sử cảnh báo vi phạm của người dùng.",
};

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId) || userId <= 0) {
    notFound();
  }
  return <AdminUserDetailClient userId={userId} />;
}
