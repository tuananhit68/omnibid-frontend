import type {
  PriceHistoryPoint,
  PriceHistoryResponse,
} from "@/lib/api/contract";
import { formatDateTime } from "@/lib/format";

export type ChartAxisMode = "sequence" | "time";

export const CHART_VIEWBOX = {
  width: 680,
  height: 268,
  padLeft: 64,
  padRight: 18,
  padTop: 20,
  padBottom: 34,
} as const;

export interface ChartPlotPoint {
  key: string;
  x: number;
  y: number;
  point: PriceHistoryPoint;
  isStart: boolean;
}

export interface ChartAxisTick {
  key: string;
  pos: number;
  label: string;
}

export interface PriceChartGeometry {
  plotPoints: ChartPlotPoint[];
  stepPath: string;
  areaPath: string;
  yTicks: ChartAxisTick[];
  xTicks: ChartAxisTick[];
  originalEndX: number | null;
  plotLeft: number;
  plotRight: number;
  plotTop: number;
  plotBottom: number;
}

export function formatShortVnd(amount: number): string {
  if (amount <= 0) return "0";
  if (amount >= 1_000_000_000) {
    const val = Number((amount / 1_000_000_000).toFixed(2));
    return `${String(val).replace(".", ",")} tỷ`;
  }
  if (amount >= 1_000_000) {
    const val = Number((amount / 1_000_000).toFixed(2));
    return `${String(val).replace(".", ",")} tr`;
  }
  if (amount >= 1_000) {
    return `${Math.round(amount / 1_000)}k`;
  }
  return `${Math.round(amount)}`;
}

function normalizePoints(data: PriceHistoryResponse): PriceHistoryPoint[] {
  const sorted = [...data.points].sort((a, b) => a.seq - b.seq);
  if (sorted.length > 0 && sorted[0].seq === 0) {
    return sorted;
  }
  return [
    {
      seq: 0,
      amount: data.startingPrice,
      delta: 0,
      createdAt: data.startTime,
      isAuto: false,
      maskedBidder: null,
    },
    ...sorted,
  ];
}

function niceStep(rawStep: number): number {
  if (rawStep <= 0) return 100_000;
  const exp = Math.floor(Math.log10(rawStep));
  const mag = 10 ** exp;
  const norm = rawStep / mag;
  if (norm <= 1) return 1 * mag;
  if (norm <= 2) return 2 * mag;
  if (norm <= 2.5) return 2.5 * mag;
  if (norm <= 5) return 5 * mag;
  if (norm <= 6) return 6 * mag;
  return 10 * mag;
}

/**
 * Tính thang đo trục Y tròn đẹp (4–5 khoảng), không tụt xa dưới startingPrice.
 */
export function buildNiceYDomain(
  minVal: number,
  maxVal: number
): {
  minY: number;
  maxY: number;
  tickValues: number[];
} {
  const safeMin = Math.max(0, minVal);
  const safeMax = Math.max(safeMin, maxVal);
  const range = safeMax - safeMin;

  if (range === 0) {
    const step = niceStep(Math.max(100_000, safeMax * 0.1));
    const low = Math.max(0, Math.floor(safeMin / step) * step - step);
    const high = low + step * 4;
    return {
      minY: low,
      maxY: high,
      tickValues: [0, 1, 2, 3, 4].map((i) => Math.round(low + step * i)),
    };
  }

  let step = niceStep(range / 4);
  let low = Math.max(0, Math.floor(safeMin / step) * step);
  let high = Math.ceil(safeMax / step) * step;

  // Thêm khoảng thở nhẹ phía trên nếu đỉnh trùng sát vạch max
  if (high - safeMax < step * 0.15) {
    high += step;
  }

  let intervals = Math.round((high - low) / step);
  if (intervals > 6) {
    step = niceStep((high - low) / 5);
    low = Math.max(0, Math.floor(safeMin / step) * step);
    high = Math.ceil(safeMax / step) * step;
    if (high - safeMax < step * 0.15) {
      high += step;
    }
    intervals = Math.max(1, Math.round((high - low) / step));
  }

  const tickValues: number[] = [];
  for (let i = 0; i <= intervals; i++) {
    tickValues.push(Math.round(low + step * i));
  }

  return { minY: low, maxY: high, tickValues };
}

function buildSequenceXTicks(plotPoints: ChartPlotPoint[]): ChartAxisTick[] {
  const count = plotPoints.length;
  if (count === 0) return [];
  if (count <= 6) {
    return plotPoints.map((pt, idx) => ({
      key: `seq-${pt.point.seq}-${idx}`,
      pos: pt.x,
      label: `#${pt.point.seq}`,
    }));
  }

  const maxSeq = plotPoints[count - 1].point.seq;
  const rawStep = maxSeq / 5;
  const stepOptions = [1, 2, 5, 10, 15, 20, 25, 50, 100, 200, 500];
  const step =
    stepOptions.find((s) => s >= rawStep) ??
    Math.ceil(rawStep / 100) * 100;

  const ticks: ChartAxisTick[] = [];
  const addedIndices = new Set<number>();

  const pushPoint = (idx: number) => {
    if (addedIndices.has(idx)) return;
    addedIndices.add(idx);
    const pt = plotPoints[idx];
    ticks.push({
      key: `seq-${pt.point.seq}-${idx}`,
      pos: pt.x,
      label: `#${pt.point.seq}`,
    });
  };

  pushPoint(0);
  for (let target = step; target < maxSeq; target += step) {
    let closestIdx = 0;
    let bestDist = Infinity;
    for (let i = 1; i < count - 1; i++) {
      const dist = Math.abs(plotPoints[i].point.seq - target);
      if (dist < bestDist) {
        bestDist = dist;
        closestIdx = i;
      }
    }
    if (closestIdx > 0 && maxSeq - plotPoints[closestIdx].point.seq >= step * 0.45) {
      pushPoint(closestIdx);
    }
  }
  pushPoint(count - 1);

  return ticks;
}

export function computePriceChartGeometry(
  data: PriceHistoryResponse,
  axisMode: ChartAxisMode
): PriceChartGeometry {
  const { width, height, padLeft, padRight, padTop, padBottom } = CHART_VIEWBOX;
  const plotLeft = padLeft;
  const plotRight = width - padRight;
  const plotTop = padTop;
  const plotBottom = height - padBottom;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  const points = normalizePoints(data);
  const amounts = points.map((p) => p.amount);
  const { minY, maxY, tickValues } = buildNiceYDomain(
    Math.min(...amounts),
    Math.max(...amounts)
  );
  const ySpan = Math.max(1, maxY - minY);
  const toY = (amount: number) =>
    plotBottom - ((amount - minY) / ySpan) * plotH;

  let plotPoints: ChartPlotPoint[] = [];
  let xTicks: ChartAxisTick[] = [];
  let originalEndX: number | null = null;

  if (axisMode === "sequence") {
    const count = points.length;
    const maxIdx = Math.max(1, count - 1);
    plotPoints = points.map((pt, idx) => ({
      key: `${pt.seq}-${idx}`,
      x: plotLeft + (idx / maxIdx) * plotW,
      y: toY(pt.amount),
      point: pt,
      isStart: pt.seq === 0,
    }));
    xTicks = buildSequenceXTicks(plotPoints);
  } else {
    const times = points.map((p) => Date.parse(p.createdAt));
    const startMs = Math.min(
      Date.parse(data.startTime) || times[0] || 0,
      ...times.filter((t) => !Number.isNaN(t))
    );
    const origEndMs = data.originalEndTime
      ? Date.parse(data.originalEndTime)
      : Number.NaN;
    const lastPtMs = times[times.length - 1] || startMs;
    const maxMsCandidate = Math.max(
      lastPtMs,
      !Number.isNaN(origEndMs) && data.extensionCount > 0 ? origEndMs : lastPtMs
    );
    const tSpan = Math.max(60_000, maxMsCandidate - startMs);
    const toX = (ms: number) =>
      plotLeft + Math.min(1, Math.max(0, (ms - startMs) / tSpan)) * plotW;

    plotPoints = points.map((pt, idx) => {
      const ms = Date.parse(pt.createdAt);
      const x = Number.isNaN(ms)
        ? plotLeft + (idx / Math.max(1, points.length - 1)) * plotW
        : toX(ms);
      return {
        key: `${pt.seq}-${idx}`,
        x,
        y: toY(pt.amount),
        point: pt,
        isStart: pt.seq === 0,
      };
    });

    if (
      data.extensionCount > 0 &&
      !Number.isNaN(origEndMs) &&
      origEndMs > startMs &&
      origEndMs <= maxMsCandidate
    ) {
      originalEndX = toX(origEndMs);
    }

    const sameDay =
      formatDateTime(startMs, "DD/MM/YYYY") ===
      formatDateTime(startMs + tSpan, "DD/MM/YYYY");
    const fmt = sameDay ? "HH:mm" : "DD/MM HH:mm";
    const tickCount = 5;
    xTicks = Array.from({ length: tickCount }).map((_, i) => {
      const ratio = i / (tickCount - 1);
      const ms = startMs + ratio * tSpan;
      return {
        key: `time-${i}`,
        pos: plotLeft + ratio * plotW,
        label: formatDateTime(ms, fmt),
      };
    });
  }

  let stepPath = "";
  let areaPath = "";
  if (plotPoints.length > 0) {
    const first = plotPoints[0];
    const segs: string[] = [`M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`];
    for (let i = 1; i < plotPoints.length; i++) {
      const curr = plotPoints[i];
      segs.push(`H ${curr.x.toFixed(1)} V ${curr.y.toFixed(1)}`);
    }
    stepPath = segs.join(" ");
    const last = plotPoints[plotPoints.length - 1];
    areaPath = `${stepPath} V ${plotBottom.toFixed(1)} H ${first.x.toFixed(1)} Z`;
    if (plotPoints.length === 1) {
      stepPath = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)} H ${last.x.toFixed(1)}`;
    }
  }

  const yTicks: ChartAxisTick[] = tickValues.map((val, idx) => ({
    key: `y-${idx}-${val}`,
    pos: toY(val),
    label: formatShortVnd(val),
  }));

  return {
    plotPoints,
    stepPath,
    areaPath,
    yTicks,
    xTicks,
    originalEndX,
    plotLeft,
    plotRight,
    plotTop,
    plotBottom,
  };
}
