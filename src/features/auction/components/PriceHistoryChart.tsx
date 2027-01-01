"use client";

import { useId, useMemo, useState } from "react";
import { Info, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import {
  SegmentedControl,
  type SegmentedOption,
} from "@/components/ui/SegmentedControl";
import { Skeleton } from "@/components/ui/Skeleton";
import { isApiError } from "@/lib/api/types";
import { formatMoney } from "@/lib/format";
import { useAuctionPriceHistory } from "../price-history-hooks";
import {
  CHART_VIEWBOX,
  computePriceChartGeometry,
  type ChartAxisMode,
} from "../price-history-utils";
import { PriceHistoryTooltip } from "./PriceHistoryTooltip";

export interface PriceHistoryChartProps {
  auctionId: number;
}

const AXIS_OPTIONS: SegmentedOption<ChartAxisMode>[] = [
  { value: "sequence", label: "Thứ tự lượt" },
  { value: "time", label: "Thời gian thực" },
];

export function PriceHistoryChart({ auctionId }: PriceHistoryChartProps) {
  const areaGradId = useId().replace(/:/g, "");
  const [axisMode, setAxisMode] = useState<ChartAxisMode>("sequence");
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch } =
    useAuctionPriceHistory(auctionId);

  const geometry = useMemo(() => {
    if (!data || data.totalBidCount === 0) return null;
    return computePriceChartGeometry(data, axisMode);
  }, [data, axisMode]);

  const activePlotPoint = useMemo(() => {
    if (!geometry || geometry.plotPoints.length === 0) return null;
    if (activeKey) {
      const matched = geometry.plotPoints.find((p) => p.key === activeKey);
      if (matched) return matched;
    }
    return geometry.plotPoints[geometry.plotPoints.length - 1];
  }, [geometry, activeKey]);

  const isDense = (geometry?.plotPoints.length ?? 0) > 15;

  return (
    <Card className="min-w-0 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h2 className="text-h3 text-text">Biến động giá</h2>
          {data && data.totalBidCount > 0 && (
            <p className="text-caption text-text-tertiary tabular">
              Khởi điểm {formatMoney(data.startingPrice)} → Hiện tại{" "}
              <strong className="text-primary-700">
                {formatMoney(data.currentPrice)}
              </strong>
            </p>
          )}
        </div>

        {data && data.totalBidCount > 0 && (
          <SegmentedControl
            ariaLabel="Chế độ trục ngang biểu đồ giá"
            options={AXIS_OPTIONS}
            value={axisMode}
            onChange={(next) => {
              setAxisMode(next);
              setActiveKey(null);
            }}
          />
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : isError ? (
        <ErrorState
          title="Không thể tải biểu đồ biến động giá"
          message={isApiError(error) ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      ) : !data || data.totalBidCount === 0 || !geometry ? (
        <div className="flex items-center gap-3 rounded-xl border border-border-subtle bg-surface-subtle px-4 py-5 text-small text-text-secondary">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface text-text-tertiary">
            <TrendingUp className="size-4.5" aria-hidden="true" />
          </span>
          <p>
            Chưa có lượt đặt giá — biểu đồ sẽ hiển thị từ lượt đặt đầu tiên.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Chú thích khớp màu biểu đồ */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-caption text-text-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-full bg-primary-600"
                style={{ backgroundColor: "var(--color-primary-600)" }}
                aria-hidden="true"
              />
              <span>Thủ công</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-full border-2 border-surface bg-warning"
                style={{
                  backgroundColor: "var(--color-warning)",
                  borderColor: "var(--color-warning-border)",
                }}
                aria-hidden="true"
              />
              <span>Tự động</span>
            </span>
            {axisMode === "time" && geometry.originalEndX !== null && (
              <span className="inline-flex items-center gap-1.5 text-warning-strong">
                <span
                  className="inline-block w-4 border-t-2 border-dashed border-warning"
                  aria-hidden="true"
                />
                <span>Gia hạn phút chót</span>
              </span>
            )}
          </div>

          {/* Biểu đồ SVG responsive dùng biến token chính xác từ tokens.css */}
          <div className="w-full overflow-hidden rounded-xl border border-border bg-surface">
            <svg
              viewBox={`0 0 ${CHART_VIEWBOX.width} ${CHART_VIEWBOX.height}`}
              role="img"
              aria-label={`Biểu đồ biến động giá phiên đấu giá với ${data.totalBidCount} lượt đặt`}
              className="block h-auto w-full select-none"
              onMouseLeave={() => setActiveKey(null)}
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

              {/* Vùng gia hạn phút chót */}
              {axisMode === "time" && geometry.originalEndX !== null && (
                <g>
                  <rect
                    x={geometry.originalEndX}
                    y={geometry.plotTop}
                    width={Math.max(
                      0,
                      geometry.plotRight - geometry.originalEndX
                    )}
                    height={geometry.plotBottom - geometry.plotTop}
                    fill="var(--color-warning-bg)"
                    fillOpacity={0.55}
                  />
                  <line
                    x1={geometry.originalEndX}
                    y1={geometry.plotTop}
                    x2={geometry.originalEndX}
                    y2={geometry.plotBottom}
                    stroke="var(--color-warning)"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                  />
                  <text
                    x={Math.min(
                      geometry.originalEndX + 6,
                      geometry.plotRight - 4
                    )}
                    y={geometry.plotTop + 12}
                    textAnchor={
                      geometry.originalEndX + 100 > geometry.plotRight
                        ? "end"
                        : "start"
                    }
                    fill="var(--color-warning-strong)"
                    fontSize={11}
                    fontWeight={500}
                  >
                    Gia hạn phút chót
                  </text>
                </g>
              )}

              {/* Lưới ngang nét đứt & nhãn trục Y */}
              {geometry.yTicks.map((tick) => (
                <g key={tick.key}>
                  <line
                    x1={geometry.plotLeft}
                    y1={tick.pos}
                    x2={geometry.plotRight}
                    y2={tick.pos}
                    stroke="var(--color-border)"
                    strokeWidth={1}
                    strokeDasharray="4 4"
                  />
                  <text
                    x={geometry.plotLeft - 8}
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
                x1={geometry.plotLeft}
                y1={geometry.plotBottom}
                x2={geometry.plotRight}
                y2={geometry.plotBottom}
                stroke="var(--color-border-strong)"
                strokeWidth={1}
              />
              {geometry.xTicks.map((tick, idx) => (
                <text
                  key={tick.key}
                  x={tick.pos}
                  y={geometry.plotBottom + 20}
                  textAnchor={
                    idx === 0
                      ? "start"
                      : idx === geometry.xTicks.length - 1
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

              {/* Vùng gradient mờ dưới đường bậc thang */}
              {geometry.areaPath && (
                <path
                  d={geometry.areaPath}
                  fill={`url(#${areaGradId})`}
                  stroke="none"
                />
              )}

              {/* Đường bậc thang stepAfter */}
              {geometry.stepPath && (
                <path
                  d={geometry.stepPath}
                  fill="none"
                  stroke="var(--color-primary-600)"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}

              {/* Đường gióng crosshair cho điểm đang chọn */}
              {activePlotPoint && (
                <line
                  x1={activePlotPoint.x}
                  y1={geometry.plotTop}
                  x2={activePlotPoint.x}
                  y2={geometry.plotBottom}
                  stroke="var(--color-primary-300)"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
              )}

              {/* Các điểm dữ liệu & vùng tương tác */}
              {geometry.plotPoints.map((pt) => {
                const isActive = activePlotPoint?.key === pt.key;
                const isAuto = pt.point.isAuto;
                const showVisibleDot = !isDense || isAuto || isActive;
                const pointLabel = pt.isStart
                  ? `Giá khởi điểm ${formatMoney(pt.point.amount)}`
                  : `Lượt #${pt.point.seq}: ${formatMoney(pt.point.amount)} (${
                      isAuto ? "Tự động" : "Thủ công"
                    })`;

                return (
                  <g key={pt.key}>
                    {isActive && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={8}
                        fill={
                          isAuto
                            ? "var(--color-warning-bg)"
                            : "var(--color-primary-100)"
                        }
                      />
                    )}
                    {showVisibleDot && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 4.8 : isAuto ? 3.8 : 3.2}
                        fill={
                          pt.isStart
                            ? "var(--color-surface)"
                            : isAuto
                              ? "var(--color-warning)"
                              : "var(--color-primary-600)"
                        }
                        stroke={
                          pt.isStart
                            ? "var(--color-text-tertiary)"
                            : "var(--color-surface)"
                        }
                        strokeWidth={isActive ? 2 : 1.5}
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isDense ? 9 : 12}
                      fill="transparent"
                      role="button"
                      tabIndex={0}
                      aria-label={pointLabel}
                      className="cursor-pointer focus-visible:outline-2 focus-visible:outline-focus"
                      onMouseEnter={() => setActiveKey(pt.key)}
                      onFocus={() => setActiveKey(pt.key)}
                      onClick={() => setActiveKey(pt.key)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          <PriceHistoryTooltip point={activePlotPoint?.point ?? null} />

          {data.sampled && (
            <p className="inline-flex items-center gap-1.5 text-caption text-text-tertiary">
              <Info className="size-3.5 shrink-0" aria-hidden="true" />
              <span>
                Đang hiển thị lấy mẫu đại diện từ {data.totalBidCount} lượt đặt.
              </span>
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
