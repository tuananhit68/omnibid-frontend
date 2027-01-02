"use client";

import Link from "next/link";
import {
  Ban,
  CheckCircle2,
  EyeOff,
  Flag,
  Gavel,
  Percent,
  Receipt,
  Star,
  Store,
  TrendingUp,
  UserPlus,
} from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import type { AdminDashboardSummary } from "@/lib/api/contract";
import { formatMoney, formatNumber } from "@/lib/format";

export interface AdminKpiSummaryGridProps {
  summary: AdminDashboardSummary;
}

function formatRate(rate: number): string {
  const pct = rate <= 1 ? rate * 100 : rate;
  return `${pct.toFixed(1)}%`;
}

export function AdminKpiSummaryGrid({ summary }: AdminKpiSummaryGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      <StatCard
        label="GMV hoàn tất"
        value={formatMoney(summary.completedGmv)}
        icon={<TrendingUp className="size-5" aria-hidden="true" />}
        tone="success"
        subText={`${formatNumber(summary.ordersCompleted)} / ${formatNumber(summary.ordersCreated)} đơn hoàn tất`}
        className="h-full"
      />

      <StatCard
        label="Giá trị đơn trung bình"
        value={formatMoney(summary.avgOrderValue)}
        icon={<Receipt className="size-5" aria-hidden="true" />}
        tone="info"
        subText={`${formatNumber(summary.ordersExpired)} quá hạn · ${formatNumber(summary.ordersCancelled)} hủy`}
        className="h-full"
      />

      <StatCard
        label="Tỷ lệ thanh toán thành công"
        value={formatRate(summary.paymentSuccessRate)}
        icon={<CheckCircle2 className="size-5" aria-hidden="true" />}
        tone="success"
        subText="Trên các đơn tạo trong kỳ"
        className="h-full"
      />

      <StatCard
        label="Tỷ lệ phiên không có người mua"
        value={formatRate(summary.unsoldRate)}
        icon={<Percent className="size-5" aria-hidden="true" />}
        tone={summary.unsoldRate > 0.4 ? "warning" : "neutral"}
        subText={`${formatNumber(summary.auctionsUnsold)} unsold / ${formatNumber(summary.auctionsEnded)} kết thúc`}
        className="h-full"
      />

      <Link
        href="/admin/users"
        className="block rounded-xl focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
      >
        <StatCard
          label="Người dùng mới"
          value={formatNumber(summary.newUsers)}
          icon={<UserPlus className="size-5" aria-hidden="true" />}
          tone="info"
          subText="Đăng ký trong khoảng ngày"
          className="h-full hover:border-primary-300"
        />
      </Link>

      <Link
        href="/admin/auctions?status=ACTIVE"
        className="block rounded-xl focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
      >
        <StatCard
          label="Phiên đang mở hiện tại"
          value={formatNumber(summary.activeAuctionsNow)}
          icon={<Gavel className="size-5" aria-hidden="true" />}
          tone="info"
          subText={`${formatNumber(summary.auctionsCreated)} phiên tạo trong kỳ`}
          className="h-full hover:border-primary-300"
        />
      </Link>

      <Link
        href="/admin/reports"
        className="block rounded-xl focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
      >
        <StatCard
          label="Báo cáo chờ xử lý"
          value={formatNumber(summary.pendingReportsNow)}
          icon={<Flag className="size-5" aria-hidden="true" />}
          tone={summary.pendingReportsNow > 0 ? "warning" : "neutral"}
          highlight={summary.pendingReportsNow > 0}
          subText="Cần quản trị viên xem xét"
          className="h-full hover:border-primary-300"
        />
      </Link>

      <Link
        href="/admin/shops?isActive=false"
        className="block rounded-xl focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
      >
        <StatCard
          label="Cửa hàng đang tạm khóa"
          value={formatNumber(summary.deactivatedShopsNow)}
          icon={
            summary.deactivatedShopsNow > 0 ? (
              <Ban className="size-5" aria-hidden="true" />
            ) : (
              <Store className="size-5" aria-hidden="true" />
            )
          }
          tone={summary.deactivatedShopsNow > 0 ? "danger" : "neutral"}
          subText="Mở danh sách cửa hàng"
          className="h-full hover:border-primary-300"
        />
      </Link>

      <Link
        href="/admin/reviews?isHidden=true"
        className="block rounded-xl focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
      >
        <StatCard
          label="Đánh giá đang ẩn"
          value={formatNumber(summary.hiddenReviewsNow)}
          icon={<EyeOff className="size-5" aria-hidden="true" />}
          tone={summary.hiddenReviewsNow > 0 ? "warning" : "neutral"}
          subText="Mở danh sách kiểm duyệt"
          className="h-full hover:border-primary-300"
        />
      </Link>

      <Link
        href="/admin/reviews"
        className="block rounded-xl focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
      >
        <StatCard
          label="Đánh giá mới"
          value={formatNumber(summary.newReviews)}
          icon={<Star className="size-5" aria-hidden="true" />}
          tone="info"
          subText="Phát sinh trong khoảng ngày"
          className="h-full hover:border-primary-300"
        />
      </Link>
    </div>
  );
}
