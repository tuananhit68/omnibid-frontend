"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Clock,
  Flag,
  History,
  ShieldAlert,
  Star,
  Store,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { isApiError } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import {
  getDateRangePreset,
  validateDashboardDateRange,
  type DashboardPresetDays,
} from "../dashboard-chart-utils";
import { useAdminDashboard } from "../dashboard-hooks";
import { AdminDailyTrendChart } from "./AdminDailyTrendChart";
import { AdminKpiSummaryGrid } from "./AdminKpiSummaryGrid";
import { AdminTopRankings } from "./AdminTopRankings";

const PRESETS: Array<{ days: DashboardPresetDays; label: string }> = [
  { days: 7, label: "7 ngày" },
  { days: 30, label: "30 ngày" },
  { days: 90, label: "90 ngày" },
];

const QUICK_LINKS = [
  { href: "/admin/reports", label: "Báo cáo vi phạm", icon: Flag },
  { href: "/admin/anomalies", label: "Phiên bất thường", icon: ShieldAlert },
  { href: "/admin/audit-logs", label: "Nhật ký hệ thống", icon: History },
  { href: "/admin/shops", label: "Cửa hàng", icon: Store },
  { href: "/admin/reviews", label: "Đánh giá", icon: Star },
];

export function AdminDashboardClient() {
  const defaultRange = getDateRangePreset(30);
  const [activePreset, setActivePreset] = useState<DashboardPresetDays | null>(
    30
  );
  const [fromInput, setFromInput] = useState(defaultRange.from);
  const [toInput, setToInput] = useState(defaultRange.to);
  const [appliedRange, setAppliedRange] = useState(defaultRange);
  const [rangeError, setRangeError] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminDashboard(appliedRange, true);

  const handleSelectPreset = (days: DashboardPresetDays) => {
    const next = getDateRangePreset(days);
    setActivePreset(days);
    setFromInput(next.from);
    setToInput(next.to);
    setRangeError(null);
    setAppliedRange(next);
  };

  const handleApplyCustomRange = (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateDashboardDateRange(fromInput, toInput);
    if (validationError) {
      setRangeError(validationError);
      return;
    }
    setRangeError(null);
    setActivePreset(null);
    setAppliedRange({ from: fromInput, to: toInput });
  };

  return (
    <div className="space-y-6">
      {/* Tiêu đề & nhãn múi giờ */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1 text-text">Tổng quan quản trị</h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-small text-text-secondary">
            <Clock className="size-4 text-text-tertiary" aria-hidden="true" />
            <span>
              Chỉ số KPI & xu hướng vận hành · GMT+7 (Asia/Ho_Chi_Minh)
              {isFetching && !isLoading ? " · Đang làm mới..." : ""}
            </span>
          </p>
        </div>

        {/* Lối tắt vận hành nhanh */}
        <div className="flex flex-wrap items-center gap-2">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-brand bg-surface px-3 text-caption font-medium text-text-secondary transition-colors hover:bg-surface-subtle hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-focus"
              >
                <Icon className="size-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Bộ chọn khoảng ngày */}
      <Card className="p-4 space-y-3">
        <form
          onSubmit={handleApplyCustomRange}
          className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between"
          noValidate
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-caption font-medium text-text-tertiary">
              Khoảng nhanh:
            </span>
            {PRESETS.map((preset) => {
              const active = activePreset === preset.days;
              return (
                <button
                  key={preset.days}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectPreset(preset.days)}
                  className={cn(
                    "inline-flex h-9 items-center rounded-lg border px-3 text-small font-medium transition-colors focus-visible:outline-2 focus-visible:outline-focus",
                    active
                      ? "border-primary-600 bg-primary-50 text-primary-700 font-semibold"
                      : "border-border-brand bg-surface text-text-secondary hover:bg-surface-subtle hover:text-text"
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-end gap-2.5">
            <div className="w-40">
              <Input
                type="date"
                label="Từ ngày"
                aria-label="Từ ngày"
                value={fromInput}
                onChange={(e) => {
                  setFromInput(e.target.value);
                  setActivePreset(null);
                  if (rangeError) setRangeError(null);
                }}
              />
            </div>
            <div className="w-40">
              <Input
                type="date"
                label="Đến ngày"
                aria-label="Đến ngày"
                value={toInput}
                onChange={(e) => {
                  setToInput(e.target.value);
                  setActivePreset(null);
                  if (rangeError) setRangeError(null);
                }}
              />
            </div>
            <Button type="submit" variant="primary" size="md">
              Áp dụng
            </Button>
          </div>
        </form>

        {rangeError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-danger-border bg-danger-bg px-3 py-2 text-caption text-danger-strong"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{rangeError}</span>
          </div>
        )}
      </Card>

      {/* Nội dung KPI */}
      {isLoading && !data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-80 w-full rounded-xl" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Skeleton className="h-72 w-full rounded-xl" />
            <Skeleton className="h-72 w-full rounded-xl" />
          </div>
        </div>
      ) : isError || !data ? (
        <ErrorState
          title="Không tải được dữ liệu KPI quản trị"
          message={
            isApiError(error)
              ? error.message
              : "Đã xảy ra lỗi khi tải số liệu tổng quan. Vui lòng thử lại."
          }
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <AdminKpiSummaryGrid summary={data.summary} />
          <AdminDailyTrendChart dailySeries={data.dailySeries} />
          <AdminTopRankings
            topCategories={data.topCategories}
            topShops={data.topShops}
          />
        </>
      )}
    </div>
  );
}
