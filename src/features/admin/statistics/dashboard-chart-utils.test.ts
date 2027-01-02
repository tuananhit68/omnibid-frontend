import { describe, expect, it } from "vitest";
import {
  buildNiceTicks,
  formatCompactVnd,
  getDateRangePreset,
  MAX_DASHBOARD_RANGE_DAYS,
  validateDashboardDateRange,
} from "./dashboard-chart-utils";

describe("dashboard-chart-utils", () => {
  it("computes nice round Y ticks including zero-data baseline", () => {
    expect(buildNiceTicks(0)).toEqual({ maxY: 4, ticks: [0, 1, 2, 3, 4] });

    const gmvTicks = buildNiceTicks(26_100_000, 4);
    expect(gmvTicks.ticks[0]).toBe(0);
    expect(gmvTicks.maxY).toBeGreaterThanOrEqual(26_100_000);
    expect(gmvTicks.ticks[gmvTicks.ticks.length - 1]).toBe(gmvTicks.maxY);
  });

  it("formats compact VND labels cleanly", () => {
    expect(formatCompactVnd(0)).toBe("0");
    expect(formatCompactVnd(500_000)).toBe("500k");
    expect(formatCompactVnd(12_500_000)).toBe("12,5 tr");
    expect(formatCompactVnd(1_250_000_000)).toBe("1,25 tỷ");
  });

  it("computes Asia/Ho_Chi_Minh date range presets accurately across UTC midnight", () => {
    // 2026-11-19T18:30:00Z = 2026-11-20 01:30 +07:00
    const nowMs = Date.parse("2026-11-19T18:30:00Z");
    expect(getDateRangePreset(7, nowMs)).toEqual({
      from: "2026-11-14",
      to: "2026-11-20",
    });
    expect(getDateRangePreset(30, nowMs)).toEqual({
      from: "2026-10-22",
      to: "2026-11-20",
    });
  });

  it("validates from <= to and max 180 inclusive days", () => {
    expect(validateDashboardDateRange("2026-11-01", "2026-11-30")).toBeNull();
    expect(validateDashboardDateRange("2026-12-01", "2026-11-30")).toContain(
      "không được lớn hơn"
    );
    // 180 inclusive days: 2026-01-01 to 2026-06-29 (31+28+31+30+31+29 = 180)
    expect(validateDashboardDateRange("2026-01-01", "2026-06-29")).toBeNull();
    // 181 inclusive days -> rejected
    const err181 = validateDashboardDateRange("2026-01-01", "2026-06-30");
    expect(err181).toContain(String(MAX_DASHBOARD_RANGE_DAYS));
  });
});
