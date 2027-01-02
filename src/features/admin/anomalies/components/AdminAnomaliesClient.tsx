"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ExternalLink,
  Info,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { isApiError } from "@/lib/api/types";
import {
  formatDateTime,
  formatDisplayCode,
  formatMoney,
  formatNumber,
} from "@/lib/format";
import {
  ANOMALY_SEVERITY_META,
  ANOMALY_TYPE_LABEL,
  AnomalySeverity,
  AnomalyType,
} from "@/types/enums";
import { useAdminAnomalies } from "../hooks";
import {
  AnomalySeverityBadge,
  AnomalySignalBadges,
} from "./AnomalySignalBadges";

const TYPE_OPTIONS = [
  { value: "", label: "Tất cả tín hiệu" },
  ...(Object.values(AnomalyType) as AnomalyType[]).map((t) => ({
    value: t,
    label: ANOMALY_TYPE_LABEL[t],
  })),
];

const SEVERITY_OPTIONS = [
  { value: "", label: "Tất cả mức độ" },
  {
    value: AnomalySeverity.LOW,
    label: `Từ ${ANOMALY_SEVERITY_META[AnomalySeverity.LOW].label}`,
  },
  {
    value: AnomalySeverity.MEDIUM,
    label: `Từ ${ANOMALY_SEVERITY_META[AnomalySeverity.MEDIUM].label}`,
  },
  {
    value: AnomalySeverity.HIGH,
    label: `Chỉ mức ${ANOMALY_SEVERITY_META[AnomalySeverity.HIGH].label}`,
  },
];

const LIMIT_OPTIONS = [
  { value: "20", label: "Tối đa 20 phiên" },
  { value: "50", label: "Tối đa 50 phiên" },
  { value: "100", label: "Tối đa 100 phiên" },
];

export function AdminAnomaliesClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlType = (searchParams.get("type") ?? "") as AnomalyType | "";
  const urlMinSeverity = (searchParams.get("minSeverity") ?? "") as
    | AnomalySeverity
    | "";
  const rawLimit = Number(searchParams.get("limit") ?? "50");
  const urlLimit = [20, 50, 100].includes(rawLimit) ? rawLimit : 50;

  const updateUrl = (updates: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === undefined || v === "" || (k === "limit" && Number(v) === 50)) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminAnomalies({
      type: urlType,
      minSeverity: urlMinSeverity,
      limit: urlLimit,
    });

  const items = data?.items ?? [];
  const hasFilters = Boolean(urlType || urlMinSeverity);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1 text-text">Giám sát phiên bất thường</h1>
          <p className="mt-1 text-small text-text-secondary">
            Phát hiện tín hiệu hành vi bất thường theo quy tắc minh bạch để hỗ
            trợ rà soát thủ công
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="md"
          disabled={isFetching}
          onClick={() => void refetch()}
          leftIcon={
            <RefreshCw
              className={`size-4 ${isFetching ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          }
        >
          Quét lại
        </Button>
      </div>

      {/* Ghi chú khách quan */}
      <div className="flex items-start gap-2.5 rounded-xl border border-info-border bg-info-bg/50 px-4 py-3 text-caption text-info">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          Các tín hiệu dựa trên hành vi đặt giá, gia hạn và hủy/đăng lại phiên
          để hỗ trợ rà soát thủ công; không tự động kết luận gian lận (ví dụ:
          đặt giá tự động hợp lệ có thể làm tăng tỷ lệ tập trung lượt đặt).
        </p>
      </div>

      {/* Summary strip */}
      {data && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          <Card className="p-3.5">
            <span className="label block">Tổng phiên gắn cờ</span>
            <p className="mt-1 text-h3 font-bold text-text tabular">
              {formatNumber(data.totalFlagged)}
            </p>
          </Card>
          <Card className="p-3.5">
            <span className="label block">Mức cao (HIGH)</span>
            <p className="mt-1 text-h3 font-bold text-danger-strong tabular">
              {formatNumber(data.highCount)}
            </p>
          </Card>
          <Card className="p-3.5">
            <span className="label block">Trung bình (MEDIUM)</span>
            <p className="mt-1 text-h3 font-bold text-warning-strong tabular">
              {formatNumber(data.mediumCount)}
            </p>
          </Card>
          <Card className="p-3.5">
            <span className="label block">Thấp (LOW)</span>
            <p className="mt-1 text-h3 font-bold text-neutral tabular">
              {formatNumber(data.lowCount)}
            </p>
          </Card>
          <Card className="col-span-2 sm:col-span-4 lg:col-span-1 p-3.5">
            <span className="label block">Cập nhật lúc</span>
            <p className="mt-1 text-small font-semibold text-text tabular">
              {formatDateTime(data.generatedAt)}
            </p>
          </Card>
        </div>
      )}

      {/* Bộ lọc */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Select
            aria-label="Lọc loại tín hiệu bất thường"
            value={urlType}
            options={TYPE_OPTIONS}
            onChange={(e) => updateUrl({ type: e.target.value })}
          />
          <Select
            aria-label="Lọc mức độ tối thiểu"
            value={urlMinSeverity}
            options={SEVERITY_OPTIONS}
            onChange={(e) => updateUrl({ minSeverity: e.target.value })}
          />
          <Select
            aria-label="Giới hạn số phiên hiển thị"
            value={String(urlLimit)}
            options={LIMIT_OPTIONS}
            onChange={(e) => updateUrl({ limit: e.target.value })}
          />
        </div>
      </Card>

      {/* Danh sách phiên */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-44 w-full rounded-xl" />
          ))}
        </div>
      ) : isError || !data ? (
        <ErrorState
          title="Không tải được danh sách phiên bất thường"
          message={
            isApiError(error)
              ? error.message
              : "Đã xảy ra lỗi khi quét phiên bất thường."
          }
          onRetry={() => void refetch()}
        />
      ) : items.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            icon={<ShieldCheck className="size-8" aria-hidden="true" />}
            title="Không phát hiện phiên bất thường nào"
            description={
              hasFilters
                ? "Không có phiên nào khớp với bộ lọc tín hiệu hoặc mức độ hiện tại."
                : "Hiện không có phiên đấu giá nào vượt ngưỡng tín hiệu cần rà soát."
            }
            action={
              hasFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => router.replace(pathname, { scroll: false })}
                >
                  Xem tất cả tín hiệu
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={item.auctionId} className="p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-small font-semibold text-text-tertiary tabular">
                      {formatDisplayCode("AUC", item.auctionId)}
                    </span>
                    <StatusBadge statusType="auction" value={item.status} />
                    <AnomalySeverityBadge
                      severity={item.severity}
                      score={item.score}
                    />
                  </div>
                  <h2 className="text-h3 text-text break-words">
                    {item.productTitle}
                  </h2>
                  <p className="text-caption text-text-secondary">
                    Người bán:{" "}
                    <Link
                      href={`/admin/users/${item.sellerId}`}
                      className="font-medium text-text hover:text-primary-600 hover:underline"
                    >
                      {item.sellerName || formatDisplayCode("USR", item.sellerId)}
                    </Link>{" "}
                    · Kết thúc:{" "}
                    <span className="tabular">
                      {formatDateTime(item.endTime)}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    href={`/admin/auctions/${item.auctionId}`}
                    className="inline-flex h-9 items-center rounded-lg border border-border-brand bg-surface px-3 text-caption font-semibold text-primary-700 hover:bg-primary-50"
                  >
                    Mở trang quản trị
                  </Link>
                  <Link
                    href={`/auctions/${item.auctionId}`}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-border-brand bg-surface px-3 text-caption font-medium text-text-secondary hover:bg-surface-subtle hover:text-text"
                  >
                    <span>Xem công khai</span>
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-lg bg-surface-subtle p-3 sm:grid-cols-4 text-small tabular">
                <div>
                  <span className="label block">Giá khởi điểm</span>
                  <span className="font-semibold text-text">
                    {formatMoney(item.startPrice)}
                  </span>
                </div>
                <div>
                  <span className="label block">Giá hiện tại</span>
                  <span className="font-semibold text-primary-700">
                    {formatMoney(item.currentPrice)}
                  </span>
                </div>
                <div>
                  <span className="label block">Lượt đặt giá</span>
                  <span className="font-semibold text-text">
                    {formatNumber(item.bidCount)}
                  </span>
                </div>
                <div>
                  <span className="label block">Số lần gia hạn</span>
                  <span className="font-semibold text-text">
                    {formatNumber(item.extensionCount)}
                  </span>
                </div>
              </div>

              <AnomalySignalBadges signals={item.signals} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
