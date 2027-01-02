"use client";

import { useId, useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import {
  SegmentedControl,
  type SegmentedOption,
} from "@/components/ui/SegmentedControl";
import type { AdminDashboardDailyPoint } from "@/lib/api/contract";
import { formatMoney } from "@/lib/format";
import {
  buildAreaPath,
  buildLinePath,
  computeDailyChartCoords,
  DASHBOARD_CHART_BOX,
  formatCompactCount,
  formatCompactVnd,
  formatFullDateVn,
} from "../dashboard-chart-utils";
import {
  AdminDailyTrendLegend,
  AdminDailyTrendTooltip,
  type DailyTrendMetricTab,
} from "./AdminDailyTrendMeta";

const METRIC_OPTIONS: SegmentedOption<DailyTrendMetricTab>[] = [
  { value: "gmv", label: "GMV & Đơn hoàn tất" },
  { value: "activity", label: "Hoạt động sàn" },
];

export interface AdminDailyTrendChartProps {
  dailySeries: AdminDashboardDailyPoint[];
}

export function AdminDailyTrendChart({
  dailySeries,
}: AdminDailyTrendChartProps) {
  const areaGradId = useId().replace(/:/g, "");
  const [metricTab, setMetricTab] = useState<DailyTrendMetricTab>("gmv");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const hasAnyData = useMemo(() => {
    if (metricTab === "gmv") {
      return dailySeries.some((p) => p.gmv > 0 || p.ordersCompleted > 0);
    }
    return dailySeries.some(
      (p) => p.newUsers > 0 || p.auctionsCreated > 0 || p.bidsPlaced > 0
    );
  }, [dailySeries, metricTab]);

  const chart = useMemo(() => {
    if (metricTab === "gmv") {
      const maxGmv = dailySeries.reduce((m, p) => Math.max(m, p.gmv), 0);
      const coords = computeDailyChartCoords(
        dailySeries,
        maxGmv,
        formatCompactVnd
      );
      const gmvYs = dailySeries.map((p) => coords.toY(p.gmv));
      return {
        coords,
        primaryLine: buildLinePath(coords.xCoords, gmvYs),
        primaryArea: buildAreaPath(coords.xCoords, gmvYs, coords.plotBottom),
        primaryYs: gmvYs,
        extraLines: [] as Array<{
          key: string;
          path: string;
          ys: number[];
          color: string;
        }>,
      };
    }

    const maxCount = dailySeries.reduce(
      (m, p) => Math.max(m, p.newUsers, p.auctionsCreated, p.bidsPlaced),
      0
    );
    const coords = computeDailyChartCoords(
      dailySeries,
      maxCount,
      formatCompactCount
    );
    const bidsYs = dailySeries.map((p) => coords.toY(p.bidsPlaced));
    const auctionsYs = dailySeries.map((p) => coords.toY(p.auctionsCreated));
    const usersYs = dailySeries.map((p) => coords.toY(p.newUsers));

    return {
      coords,
      primaryLine: buildLinePath(coords.xCoords, bidsYs),
      primaryArea: "",
      primaryYs: bidsYs,
      extraLines: [
        {
          key: "auctionsCreated",
          path: buildLinePath(coords.xCoords, auctionsYs),
          ys: auctionsYs,
          color: "var(--color-success-strong)",
        },
        {
          key: "newUsers",
          path: buildLinePath(coords.xCoords, usersYs),
          ys: usersYs,
          color: "var(--color-warning)",
        },
      ],
    };
  }, [dailySeries, metricTab]);

  const activeIdx =
    dailySeries.length === 0
      ? null
      : hoverIdx !== null && hoverIdx < dailySeries.length
        ? hoverIdx
        : dailySeries.length - 1;
  const activePoint = activeIdx !== null ? dailySeries[activeIdx] : null;
  const isDense = dailySeries.length > 20;

  return (
    <Card className="min-w-0 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-h3 text-text">Xu hướng theo ngày</h2>
          <p className="text-caption text-text-tertiary">
            Theo dõi diễn biến GMV, đơn hoàn tất và hoạt động đặt giá theo múi
            giờ Việt Nam
          </p>
        </div>

        <SegmentedControl
          ariaLabel="Chọn nhóm chỉ số biểu đồ"
          options={METRIC_OPTIONS}
          value={metricTab}
          onChange={(next) => {
            setMetricTab(next);
            setHoverIdx(null);
          }}
        />
      </div>

      {/* Chú thích màu khớp SVG token */}
      <AdminDailyTrendLegend metricTab={metricTab} />

      {dailySeries.length === 0 ? (
        <div className="flex items-center gap-3 rounded-xl border border-border-subtle bg-surface-subtle px-4 py-6 text-small text-text-secondary">
          <BarChart3
            className="size-5 shrink-0 text-text-tertiary"
            aria-hidden="true"
          />
          <span>Không có dữ liệu chuỗi ngày trong khoảng thời gian đã chọn.</span>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative w-full overflow-hidden rounded-xl border border-border bg-surface">
            <svg
              viewBox={`0 0 ${DASHBOARD_CHART_BOX.width} ${DASHBOARD_CHART_BOX.height}`}
              role="img"
              aria-label="Biểu đồ xu hướng KPI quản trị theo ngày"
              className="block h-auto w-full select-none"
              onMouseLeave={() => setHoverIdx(null)}
            >
              <defs>
                <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--color-primary-600)"
                    stopOpacity={0.14}
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--color-primary-600)"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>

              {/* Lưới ngang nét đứt & nhãn trục Y */}
              {chart.coords.yTicks.map((tick) => (
                <g key={tick.key}>
                  <line
                    x1={chart.coords.plotLeft}
                    y1={tick.pos}
                    x2={chart.coords.plotRight}
                    y2={tick.pos}
                    stroke="var(--color-border)"
                    strokeWidth={1}
                    strokeDasharray="4 4"
                  />
                  <text
                    x={chart.coords.plotLeft - 8}
                    y={tick.pos + 4}
                    textAnchor="end"
                    fill="var(--color-text-tertiary)"
                    fontSize={11}
                    className="tabular"
                  >
                    {tick.label}
                  </text>
                </g>
              ))}

              {/* Trục đáy & nhãn trục X */}
              <line
                x1={chart.coords.plotLeft}
                y1={chart.coords.plotBottom}
                x2={chart.coords.plotRight}
                y2={chart.coords.plotBottom}
                stroke="var(--color-border-strong)"
                strokeWidth={1}
              />
              {chart.coords.xTicks.map((tick, idx) => (
                <text
                  key={tick.key}
                  x={tick.pos}
                  y={chart.coords.plotBottom + 20}
                  textAnchor={
                    idx === 0
                      ? "start"
                      : idx === chart.coords.xTicks.length - 1
                        ? "end"
                        : "middle"
                  }
                  fill="var(--color-text-tertiary)"
                  fontSize={11}
                  className="tabular"
                >
                  {tick.label}
                </text>
              ))}

              {/* Vùng gradient dưới đường GMV */}
              {chart.primaryArea && (
                <path
                  d={chart.primaryArea}
                  fill={`url(#${areaGradId})`}
                  stroke="none"
                />
              )}

              {/* Đường phụ cho tab Hoạt động sàn — BẮT BUỘC fill="none" */}
              {chart.extraLines.map((series) => (
                <path
                  key={series.key}
                  d={series.path}
                  fill="none"
                  stroke={series.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ))}

              {/* Đường chính — BẮT BUỘC fill="none" */}
              {chart.primaryLine && (
                <path
                  d={chart.primaryLine}
                  fill="none"
                  stroke="var(--color-primary-600)"
                  strokeWidth={2.2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}

              {/* Đường gióng dọc tại ngày đang chọn */}
              {activeIdx !== null && (
                <line
                  x1={chart.coords.xCoords[activeIdx]}
                  y1={chart.coords.plotTop}
                  x2={chart.coords.xCoords[activeIdx]}
                  y2={chart.coords.plotBottom}
                  stroke="var(--color-primary-300)"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
              )}

              {/* Điểm tương tác theo từng ngày */}
              {dailySeries.map((pt, idx) => {
                const cx = chart.coords.xCoords[idx];
                const cy = chart.primaryYs[idx];
                const isActive = activeIdx === idx;
                const showDot = !isDense || isActive;

                return (
                  <g key={pt.date}>
                    {isActive && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={7}
                        fill="var(--color-primary-100)"
                      />
                    )}
                    {showDot && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isActive ? 4.2 : 3}
                        fill="var(--color-primary-600)"
                        stroke="var(--color-surface)"
                        strokeWidth={1.5}
                      />
                    )}
                    {isActive &&
                      chart.extraLines.map((extra) => (
                        <circle
                          key={`${extra.key}-${pt.date}`}
                          cx={cx}
                          cy={extra.ys[idx]}
                          r={3.8}
                          fill={extra.color}
                          stroke="var(--color-surface)"
                          strokeWidth={1.5}
                        />
                      ))}
                    <rect
                      x={cx - 10}
                      y={chart.coords.plotTop}
                      width={20}
                      height={chart.coords.plotBottom - chart.coords.plotTop}
                      fill="transparent"
                      role="button"
                      tabIndex={0}
                      aria-label={`Ngày ${formatFullDateVn(pt.date)}: GMV ${formatMoney(pt.gmv)}, ${pt.ordersCompleted} đơn hoàn tất`}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoverIdx(idx)}
                      onFocus={() => setHoverIdx(idx)}
                      onClick={() => setHoverIdx(idx)}
                    />
                  </g>
                );
              })}
            </svg>

            {!hasAnyData && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="rounded-lg border border-border-subtle bg-surface/95 px-3 py-1.5 text-caption text-text-secondary shadow-xs">
                  Chưa có dữ liệu phát sinh trong khoảng thời gian đã chọn
                </span>
              </div>
            )}
          </div>

          {/* Tooltip cố định thân thiện cho cả desktop & mobile */}
          <AdminDailyTrendTooltip point={activePoint} metricTab={metricTab} />
        </div>
      )}
    </Card>
  );
}
