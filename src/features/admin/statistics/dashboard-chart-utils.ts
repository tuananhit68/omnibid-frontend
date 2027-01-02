import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import type { AdminDashboardDailyPoint } from "@/lib/api/contract";

dayjs.extend(utc);
dayjs.extend(timezone);

export const DASHBOARD_TIMEZONE = "Asia/Ho_Chi_Minh";
export const MAX_DASHBOARD_RANGE_DAYS = 180;

export const DASHBOARD_CHART_BOX = {
  width: 720,
  height: 264,
  padLeft: 64,
  padRight: 20,
  padTop: 20,
  padBottom: 34,
} as const;

export type DashboardPresetDays = 7 | 30 | 90;

export function getDateRangePreset(
  days: DashboardPresetDays,
  nowMs: number = Date.now()
): { from: string; to: string } {
  const today = dayjs(nowMs).tz(DASHBOARD_TIMEZONE);
  const start = today.subtract(days - 1, "day");
  return {
    from: start.format("YYYY-MM-DD"),
    to: today.format("YYYY-MM-DD"),
  };
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Kiểm tra khoảng ngày hợp lệ (`from <= to`, tối đa 180 ngày bao gồm cả 2 đầu).
 */
export function validateDashboardDateRange(
  from: string,
  to: string
): string | null {
  if (!ISO_DATE_RE.test(from) || !ISO_DATE_RE.test(to)) {
    return "Vui lòng chọn ngày hợp lệ theo định dạng YYYY-MM-DD.";
  }
  const fromDate = dayjs.utc(from, "YYYY-MM-DD", true);
  const toDate = dayjs.utc(to, "YYYY-MM-DD", true);
  if (!fromDate.isValid() || !toDate.isValid()) {
    return "Khoảng ngày không hợp lệ.";
  }
  if (fromDate.isAfter(toDate)) {
    return "Ngày bắt đầu không được lớn hơn ngày kết thúc.";
  }
  const spanDays = toDate.diff(fromDate, "day") + 1;
  if (spanDays > MAX_DASHBOARD_RANGE_DAYS) {
    return `Khoảng thời gian tối đa là ${MAX_DASHBOARD_RANGE_DAYS} ngày (hiện đang chọn ${spanDays} ngày).`;
  }
  return null;
}

export function formatCompactVnd(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "0";
  if (amount >= 1_000_000_000) {
    const val = Number((amount / 1_000_000_000).toFixed(2));
    return `${String(val).replace(".", ",")} tỷ`;
  }
  if (amount >= 1_000_000) {
    const val = Number((amount / 1_000_000).toFixed(1));
    return `${String(val).replace(".", ",")} tr`;
  }
  if (amount >= 1_000) {
    return `${Math.round(amount / 1_000)}k`;
  }
  return String(Math.round(amount));
}

export function formatCompactCount(count: number): string {
  if (!Number.isFinite(count) || count <= 0) return "0";
  if (count >= 1_000_000) {
    return `${String(Number((count / 1_000_000).toFixed(1))).replace(".", ",")}M`;
  }
  if (count >= 1_000) {
    return `${String(Number((count / 1_000).toFixed(1))).replace(".", ",")}k`;
  }
  return String(Math.round(count));
}

export function formatShortDateVn(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

export function formatFullDateVn(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function niceStep(rawStep: number): number {
  if (rawStep <= 0) return 1;
  const exp = Math.floor(Math.log10(rawStep));
  const mag = 10 ** exp;
  const norm = rawStep / mag;
  if (norm <= 1) return 1 * mag;
  if (norm <= 2) return 2 * mag;
  if (norm <= 2.5) return 2.5 * mag;
  if (norm <= 5) return 5 * mag;
  return 10 * mag;
}

/**
 * Tạo mảng mốc tròn đẹp từ 0 đến >= maxValue (4–5 khoảng).
 */
export function buildNiceTicks(
  maxValue: number,
  intervals = 4
): { maxY: number; ticks: number[] } {
  const safeMax = Number.isFinite(maxValue) && maxValue > 0 ? maxValue : 0;
  if (safeMax === 0) {
    return { maxY: 4, ticks: [0, 1, 2, 3, 4] };
  }
  const step = niceStep(safeMax / Math.max(1, intervals));
  let maxY = Math.ceil(safeMax / step) * step;
  if (maxY - safeMax < step * 0.1) {
    maxY += step;
  }
  const count = Math.max(1, Math.round(maxY / step));
  const ticks: number[] = [];
  for (let i = 0; i <= count; i++) {
    ticks.push(Math.round(step * i));
  }
  return { maxY, ticks };
}

export interface TrendAxisTick {
  key: string;
  pos: number;
  label: string;
}

export interface DailySeriesCoordinates {
  xCoords: number[];
  yTicks: TrendAxisTick[];
  xTicks: TrendAxisTick[];
  maxY: number;
  plotLeft: number;
  plotRight: number;
  plotTop: number;
  plotBottom: number;
  toY: (val: number) => number;
}

export function computeDailyChartCoords(
  series: AdminDashboardDailyPoint[],
  maxVal: number,
  formatY: (val: number) => string
): DailySeriesCoordinates {
  const { width, height, padLeft, padRight, padTop, padBottom } =
    DASHBOARD_CHART_BOX;
  const plotLeft = padLeft;
  const plotRight = width - padRight;
  const plotTop = padTop;
  const plotBottom = height - padBottom;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  const { maxY, ticks } = buildNiceTicks(maxVal, 4);
  const toY = (val: number) => {
    const ratio = Math.min(1, Math.max(0, val / Math.max(1, maxY)));
    return plotBottom - ratio * plotH;
  };

  const count = series.length;
  const xCoords = series.map((_, idx) =>
    count <= 1 ? plotLeft + plotW / 2 : plotLeft + (idx / (count - 1)) * plotW
  );

  const yTicks: TrendAxisTick[] = ticks.map((val, idx) => ({
    key: `y-${idx}-${val}`,
    pos: toY(val),
    label: formatY(val),
  }));

  const xTicks: TrendAxisTick[] = [];
  if (count > 0) {
    const maxLabels = Math.min(6, count);
    const chosen = new Set<number>();
    if (count <= 6) {
      for (let i = 0; i < count; i++) chosen.add(i);
    } else {
      for (let i = 0; i < maxLabels; i++) {
        const idx = Math.round((i / (maxLabels - 1)) * (count - 1));
        chosen.add(idx);
      }
    }
    for (const idx of Array.from(chosen).sort((a, b) => a - b)) {
      xTicks.push({
        key: `x-${series[idx].date}-${idx}`,
        pos: xCoords[idx],
        label: formatShortDateVn(series[idx].date),
      });
    }
  }

  return {
    xCoords,
    yTicks,
    xTicks,
    maxY,
    plotLeft,
    plotRight,
    plotTop,
    plotBottom,
    toY,
  };
}

export function buildLinePath(xs: number[], ys: number[]): string {
  if (xs.length === 0 || xs.length !== ys.length) return "";
  return xs
    .map((x, idx) => `${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${ys[idx].toFixed(1)}`)
    .join(" ");
}

export function buildAreaPath(
  xs: number[],
  ys: number[],
  plotBottom: number
): string {
  if (xs.length === 0 || xs.length !== ys.length) return "";
  const line = buildLinePath(xs, ys);
  const firstX = xs[0].toFixed(1);
  const lastX = xs[xs.length - 1].toFixed(1);
  return `${line} L ${lastX} ${plotBottom.toFixed(1)} L ${firstX} ${plotBottom.toFixed(1)} Z`;
}
