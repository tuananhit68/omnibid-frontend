"use client";

import type { AdminDashboardDailyPoint } from "@/lib/api/contract";
import { formatMoney, formatNumber } from "@/lib/format";
import { formatFullDateVn } from "../dashboard-chart-utils";

export type DailyTrendMetricTab = "gmv" | "activity";

export function AdminDailyTrendLegend({
  metricTab,
}: {
  metricTab: DailyTrendMetricTab;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-caption text-text-secondary">
      {metricTab === "gmv" ? (
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-2.5 rounded-full bg-primary-600"
            style={{ backgroundColor: "var(--color-primary-600)" }}
            aria-hidden="true"
          />
          <span>GMV hoàn tất (VND)</span>
        </span>
      ) : (
        <>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full bg-primary-600"
              style={{ backgroundColor: "var(--color-primary-600)" }}
              aria-hidden="true"
            />
            <span>Lượt đặt giá</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full bg-success-strong"
              style={{ backgroundColor: "var(--color-success-strong)" }}
              aria-hidden="true"
            />
            <span>Phiên tạo mới</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full bg-warning"
              style={{ backgroundColor: "var(--color-warning)" }}
              aria-hidden="true"
            />
            <span>Người dùng mới</span>
          </span>
        </>
      )}
    </div>
  );
}

export function AdminDailyTrendTooltip({
  point,
  metricTab,
}: {
  point: AdminDashboardDailyPoint | null;
  metricTab: DailyTrendMetricTab;
}) {
  if (!point) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-small tabular">
      <span className="font-semibold text-text">
        Ngày {formatFullDateVn(point.date)}
      </span>
      {metricTab === "gmv" ? (
        <div className="flex flex-wrap items-center gap-4 text-text-secondary">
          <span>
            GMV:{" "}
            <strong className="text-primary-700">
              {formatMoney(point.gmv)}
            </strong>
          </span>
          <span>
            Đơn hoàn tất:{" "}
            <strong className="text-text">
              {formatNumber(point.ordersCompleted)}
            </strong>
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-4 text-text-secondary">
          <span>
            Lượt đặt giá:{" "}
            <strong className="text-primary-700">
              {formatNumber(point.bidsPlaced)}
            </strong>
          </span>
          <span>
            Phiên tạo mới:{" "}
            <strong className="text-success-strong">
              {formatNumber(point.auctionsCreated)}
            </strong>
          </span>
          <span>
            Người dùng mới:{" "}
            <strong className="text-warning-strong">
              {formatNumber(point.newUsers)}
            </strong>
          </span>
        </div>
      )}
    </div>
  );
}
