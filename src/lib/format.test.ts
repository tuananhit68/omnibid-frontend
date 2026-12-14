import { afterEach, describe, expect, it, vi } from "vitest";
import {
  calculateCountdown,
  dayjs,
  formatBidTimestamp,
  formatDate,
  formatDateTime,
  formatDisplayCode,
  formatMoney,
  formatNumber,
  formatRelativeTime,
  formatTime,
  parseBackendDateTime,
  toBackendDateTimeString,
  VIETNAM_TIMEZONE,
} from "@/lib/format";

describe("formatMoney", () => {
  it("formats positive integers with dot thousand separators and VND symbol", () => {
    // Arrange
    const amount = 21500000;

    // Act
    const result = formatMoney(amount);

    // Assert
    expect(result).toBe("21.500.000 ₫");
  });

  it("formats small integers under 1000 without thousand separators", () => {
    // Arrange
    const amount = 500;

    // Act
    const result = formatMoney(amount);

    // Assert
    expect(result).toBe("500 ₫");
  });

  it("formats numeric strings and rounds decimal amounts to nearest integer", () => {
    // Arrange
    const numericString = "1500000";
    const roundUpValue = 1234.6;
    const roundDownValue = 1234.4;

    // Act
    const fromString = formatMoney(numericString);
    const roundedUp = formatMoney(roundUpValue);
    const roundedDown = formatMoney(roundDownValue);

    // Assert
    expect(fromString).toBe("1.500.000 ₫");
    expect(roundedUp).toBe("1.235 ₫");
    expect(roundedDown).toBe("1.234 ₫");
  });

  it("returns '0 ₫' when amount is zero or negative zero", () => {
    // Arrange
    const zeroNum = 0;
    const zeroStr = "0";
    const negZero = -0;

    // Act & Assert
    expect(formatMoney(zeroNum)).toBe("0 ₫");
    expect(formatMoney(zeroStr)).toBe("0 ₫");
    expect(formatMoney(negZero)).toBe("0 ₫");
  });

  it("preserves minus sign when amount is negative", () => {
    // Arrange
    const largeNegative = -50000;
    const smallNegative = -500;

    // Act
    const largeResult = formatMoney(largeNegative);
    const smallResult = formatMoney(smallNegative);

    // Assert
    expect(largeResult).toBe("-50.000 ₫");
    expect(smallResult).toBe("-500 ₫");
  });

  it("returns '0 ₫' when amount is null, undefined, empty string, NaN, or non-numeric string", () => {
    // Arrange
    const invalidInputs: Array<number | string | null | undefined> = [
      null,
      undefined,
      "",
      Number.NaN,
      "abc",
    ];

    // Act & Assert
    for (const input of invalidInputs) {
      expect(formatMoney(input)).toBe("0 ₫");
    }
  });
});

describe("formatNumber", () => {
  it("formats positive integers and numeric strings with dot separators", () => {
    // Arrange
    const numValue = 1250000;
    const strValue = "42000";
    const decimalValue = 999.5;

    // Act
    const numResult = formatNumber(numValue);
    const strResult = formatNumber(strValue);
    const decimalResult = formatNumber(decimalValue);

    // Assert
    expect(numResult).toBe("1.250.000");
    expect(strResult).toBe("42.000");
    expect(decimalResult).toBe("1.000");
  });

  it("formats zero and negative numbers accurately", () => {
    // Arrange
    const zero = 0;
    const negative = -12345;

    // Act
    const zeroResult = formatNumber(zero);
    const negativeResult = formatNumber(negative);

    // Assert
    expect(zeroResult).toBe("0");
    expect(negativeResult).toBe("-12.345");
  });

  it("returns '0' when value is null, undefined, empty string, NaN, or invalid string", () => {
    // Arrange
    const invalidValues: Array<number | string | null | undefined> = [
      null,
      undefined,
      "",
      Number.NaN,
      "invalid",
    ];

    // Act & Assert
    for (const value of invalidValues) {
      expect(formatNumber(value)).toBe("0");
    }
  });
});

describe("parseBackendDateTime", () => {
  it("preserves local clock time when ISO string already has +07:00 offset", () => {
    // Arrange
    const isoWithOffset = "2026-05-10T14:30:45+07:00";

    // Act
    const parsed = parseBackendDateTime(isoWithOffset);

    // Assert
    expect(parsed).not.toBeNull();
    expect(parsed?.format("YYYY-MM-DD HH:mm:ss")).toBe("2026-05-10 14:30:45");
  });

  it("converts UTC ISO string to Asia/Ho_Chi_Minh timezone (+07:00)", () => {
    // Arrange
    const utcIso = "2026-05-10T07:30:00Z";

    // Act
    const parsed = parseBackendDateTime(utcIso);

    // Assert
    expect(parsed).not.toBeNull();
    expect(parsed?.format("YYYY-MM-DD HH:mm")).toBe("2026-05-10 14:30");
  });

  it("parses Date objects and epoch millisecond timestamps into Vietnam timezone", () => {
    // Arrange
    const epochMs = Date.UTC(2026, 4, 10, 7, 30, 0);
    const dateObj = new Date(epochMs);

    // Act
    const fromEpoch = parseBackendDateTime(epochMs);
    const fromDate = parseBackendDateTime(dateObj);

    // Assert
    expect(fromEpoch?.format("YYYY-MM-DD HH:mm")).toBe("2026-05-10 14:30");
    expect(fromDate?.format("YYYY-MM-DD HH:mm")).toBe("2026-05-10 14:30");
  });

  it("returns null when input is null, undefined, empty string, or invalid date string", () => {
    // Arrange
    const invalidDates: Array<string | null | undefined> = [
      null,
      undefined,
      "",
      "not-a-date",
    ];

    // Act & Assert
    for (const value of invalidDates) {
      expect(parseBackendDateTime(value)).toBeNull();
    }
  });
});

describe("formatDateTime, formatDate, formatTime, and formatBidTimestamp", () => {
  it("formats valid UTC timestamps into Vietnam timezone with expected templates", () => {
    // Arrange
    const utcIso = "2026-05-10T07:30:45Z";

    // Act
    const dateTime = formatDateTime(utcIso);
    const customDateTime = formatDateTime(utcIso, "YYYY-MM-DD HH:mm:ss");
    const dateOnly = formatDate(utcIso);
    const timeOnly = formatTime(utcIso);
    const bidTimestamp = formatBidTimestamp(utcIso);

    // Assert
    expect(dateTime).toBe("10/05/2026 14:30");
    expect(customDateTime).toBe("2026-05-10 14:30:45");
    expect(dateOnly).toBe("10/05/2026");
    expect(timeOnly).toBe("14:30");
    expect(bidTimestamp).toBe("10/05 14:30:45");
  });

  it("rolls date forward when UTC timestamp crosses midnight in +07:00", () => {
    // Arrange
    const lateUtc = "2026-05-10T18:15:00Z";

    // Act
    const result = formatDateTime(lateUtc);

    // Assert
    expect(result).toBe("11/05/2026 01:15");
  });

  it("returns '--' when input is null, undefined, empty, or invalid", () => {
    // Arrange
    const invalidInputs: Array<string | null | undefined> = [
      null,
      undefined,
      "",
      "invalid-date",
    ];

    // Act & Assert
    for (const input of invalidInputs) {
      expect(formatDateTime(input)).toBe("--");
      expect(formatDate(input)).toBe("--");
      expect(formatTime(input)).toBe("--");
      expect(formatBidTimestamp(input)).toBe("--");
    }
  });
});

describe("formatRelativeTime", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns Vietnamese relative past text when explicit now is provided", () => {
    // Arrange
    const now = dayjs.tz("2026-05-10T14:35:00", VIETNAM_TIMEZONE);
    const fiveMinutesAgo = "2026-05-10T14:30:00+07:00";

    // Act
    const result = formatRelativeTime(fiveMinutesAgo, now);

    // Assert
    expect(result).toBe("5 phút trước");
  });

  it("returns Vietnamese relative future text when target is after now", () => {
    // Arrange
    const now = new Date("2026-05-10T07:30:00Z");
    const twoHoursLater = "2026-05-10T09:30:00Z";

    // Act
    const result = formatRelativeTime(twoHoursLater, now);

    // Assert
    expect(result).toBe("2 giờ tới");
  });

  it("uses current system time when now argument is omitted", () => {
    // Arrange
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-10T07:35:00Z"));
    const fiveMinutesAgo = "2026-05-10T07:30:00Z";

    // Act
    const result = formatRelativeTime(fiveMinutesAgo);

    // Assert
    expect(result).toBe("5 phút trước");
  });

  it("returns '--' when target value is null, undefined, or invalid", () => {
    // Arrange & Act & Assert
    expect(formatRelativeTime(null)).toBe("--");
    expect(formatRelativeTime(undefined)).toBe("--");
    expect(formatRelativeTime("invalid")).toBe("--");
  });
});

describe("toBackendDateTimeString", () => {
  it("appends +07:00 offset when string input has no timezone offset", () => {
    // Arrange
    const localInput = "2026-05-10T14:30";

    // Act
    const result = toBackendDateTimeString(localInput);

    // Assert
    expect(result).toBe("2026-05-10T14:30:00+07:00");
  });

  it("preserves exact instant and converts to +07:00 when string input already has Z or numeric offset", () => {
    // Arrange
    const utcInput = "2026-05-10T07:30:00Z";
    const plusTwoInput = "2026-05-10T09:30:00+02:00";

    // Act
    const fromUtc = toBackendDateTimeString(utcInput);
    const fromPlusTwo = toBackendDateTimeString(plusTwoInput);

    // Assert
    expect(fromUtc).toBe("2026-05-10T14:30:00+07:00");
    expect(fromPlusTwo).toBe("2026-05-10T14:30:00+07:00");
  });

  it("converts Date and dayjs instances to ISO string with +07:00 offset", () => {
    // Arrange
    const dateObj = new Date("2026-05-10T07:30:00Z");
    const dayjsObj = dayjs.utc("2026-05-10T07:30:00");

    // Act
    const fromDate = toBackendDateTimeString(dateObj);
    const fromDayjs = toBackendDateTimeString(dayjsObj);

    // Assert
    expect(fromDate).toBe("2026-05-10T14:30:00+07:00");
    expect(fromDayjs).toBe("2026-05-10T14:30:00+07:00");
  });
});

describe("calculateCountdown", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns zeroed CountdownInfo with isLessThanFiveMinutes=false when endTime is null, undefined, empty, or invalid", () => {
    // Arrange
    const invalidInputs: Array<string | null | undefined> = [
      null,
      undefined,
      "",
      "invalid-date",
    ];

    // Act & Assert
    for (const input of invalidInputs) {
      expect(calculateCountdown(input, 0, 1000)).toEqual({
        days: 0,
        hours: "00",
        minutes: "00",
        seconds: "00",
        totalSeconds: 0,
        formatted: "00:00:00",
        isLessThanFiveMinutes: false,
        isZero: true,
      });
    }
  });

  it("returns zeroed CountdownInfo with isLessThanFiveMinutes=true when endTime is in the past or exactly now", () => {
    // Arrange
    const nowMs = Date.parse("2026-05-10T10:00:00Z");
    const pastEndTime = "2026-05-10T09:59:59Z";
    const exactEndTime = "2026-05-10T10:00:00Z";

    // Act
    const pastResult = calculateCountdown(pastEndTime, 0, nowMs);
    const exactResult = calculateCountdown(exactEndTime, 0, nowMs);

    // Assert
    const expected = {
      days: 0,
      hours: "00",
      minutes: "00",
      seconds: "00",
      totalSeconds: 0,
      formatted: "00:00:00",
      isLessThanFiveMinutes: true,
      isZero: true,
    };
    expect(pastResult).toEqual(expected);
    expect(exactResult).toEqual(expected);
  });

  it("marks isLessThanFiveMinutes=true at 300s and false at 301s", () => {
    // Arrange
    const nowMs = Date.parse("2026-05-10T10:00:00Z");
    const exactlyFiveMinEnd = "2026-05-10T10:05:00Z";
    const fiveMinOneSecEnd = "2026-05-10T10:05:01Z";

    // Act
    const at300s = calculateCountdown(exactlyFiveMinEnd, 0, nowMs);
    const at301s = calculateCountdown(fiveMinOneSecEnd, 0, nowMs);

    // Assert
    expect(at300s.totalSeconds).toBe(300);
    expect(at300s.formatted).toBe("00:05:00");
    expect(at300s.isLessThanFiveMinutes).toBe(true);
    expect(at300s.isZero).toBe(false);

    expect(at301s.totalSeconds).toBe(301);
    expect(at301s.formatted).toBe("00:05:01");
    expect(at301s.isLessThanFiveMinutes).toBe(false);
    expect(at301s.isZero).toBe(false);
  });

  it("formats HH:mm:ss when remaining time is under 24 hours", () => {
    // Arrange
    const nowMs = Date.parse("2026-05-10T00:00:00Z");
    const endTime = "2026-05-10T23:59:59Z";

    // Act
    const result = calculateCountdown(endTime, 0, nowMs);

    // Assert
    expect(result).toEqual({
      days: 0,
      hours: "23",
      minutes: "59",
      seconds: "59",
      totalSeconds: 86399,
      formatted: "23:59:59",
      isLessThanFiveMinutes: false,
      isZero: false,
    });
  });

  it("formats 'X ngày Y giờ' when remaining time is 24 hours or more", () => {
    // Arrange
    const nowMs = Date.parse("2026-05-10T00:00:00Z");
    const exactOneDayEnd = "2026-05-11T00:00:00Z";
    const multiDayEnd = "2026-05-12T05:10:00Z";

    // Act
    const oneDay = calculateCountdown(exactOneDayEnd, 0, nowMs);
    const multiDay = calculateCountdown(multiDayEnd, 0, nowMs);

    // Assert
    expect(oneDay.days).toBe(1);
    expect(oneDay.hours).toBe("24");
    expect(oneDay.formatted).toBe("1 ngày 0 giờ");
    expect(oneDay.isZero).toBe(false);

    expect(multiDay.days).toBe(2);
    expect(multiDay.formatted).toBe("2 ngày 5 giờ");
    expect(multiDay.isZero).toBe(false);
  });

  it("applies positive and negative serverOffsetMs to remaining duration", () => {
    // Arrange
    const nowMs = Date.parse("2026-05-10T10:00:00Z");
    const endTime = "2026-05-10T10:02:00Z"; // 120s ahead of client

    // Act
    const serverAhead = calculateCountdown(endTime, 30_000, nowMs); // 90s left
    const serverBehind = calculateCountdown(endTime, -30_000, nowMs); // 150s left

    // Assert
    expect(serverAhead.totalSeconds).toBe(90);
    expect(serverAhead.formatted).toBe("00:01:30");
    expect(serverBehind.totalSeconds).toBe(150);
    expect(serverBehind.formatted).toBe("00:02:30");
  });

  it("uses Date.now() when nowMs is omitted", () => {
    // Arrange
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-10T10:00:00Z"));
    const endTime = "2026-05-10T10:01:05Z";

    // Act
    const result = calculateCountdown(endTime);

    // Assert
    expect(result.totalSeconds).toBe(65);
    expect(result.formatted).toBe("00:01:05");
  });
});

describe("formatDisplayCode", () => {
  it("formats numeric and string IDs with prefix", () => {
    // Arrange & Act & Assert
    expect(formatDisplayCode("AUC", 12)).toBe("AUC-12");
    expect(formatDisplayCode("ORD", "9")).toBe("ORD-9");
  });

  it("formats numeric ID 0 without treating it as empty", () => {
    // Arrange
    const id = 0;

    // Act
    const result = formatDisplayCode("AUC", id);

    // Assert
    expect(result).toBe("AUC-0");
  });

  it("avoids duplicating prefix when ID already starts with prefix", () => {
    // Arrange
    const id = "PRD-5";

    // Act
    const result = formatDisplayCode("PRD", id);

    // Assert
    expect(result).toBe("PRD-5");
  });

  it("returns empty string when ID is empty, null, or undefined", () => {
    // Arrange & Act & Assert
    expect(formatDisplayCode("REP", "")).toBe("");
    expect(formatDisplayCode("USR", null as unknown as string)).toBe("");
    expect(formatDisplayCode("USR", undefined as unknown as string)).toBe("");
  });
});
