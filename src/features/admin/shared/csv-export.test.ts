import { describe, expect, it } from "vitest";
import {
  buildFallbackCsvFilename,
  isExportTruncatedHeader,
  parseContentDispositionFilename,
} from "./csv-export";

describe("csv-export helpers", () => {
  it("parses safe filenames from Content-Disposition (quoted, plain, RFC 5987) with fallback", () => {
    const fallback = "omnibid-orders-20261120.csv";

    expect(
      parseContentDispositionFilename(
        'attachment; filename="omnibid-orders-20261120.csv"',
        fallback
      )
    ).toBe("omnibid-orders-20261120.csv");

    expect(
      parseContentDispositionFilename(
        "attachment; filename=omnibid-users-20261120.csv",
        fallback
      )
    ).toBe("omnibid-users-20261120.csv");

    expect(
      parseContentDispositionFilename(
        "attachment; filename*=UTF-8''omnibid-shops-20261120.csv",
        fallback
      )
    ).toBe("omnibid-shops-20261120.csv");

    // Sanitize path traversal
    expect(
      parseContentDispositionFilename(
        'attachment; filename="../../etc/passwd.csv"',
        fallback
      )
    ).toBe(".._.._etc_passwd.csv");

    // Missing header -> fallback
    expect(parseContentDispositionFilename(undefined, fallback)).toBe(fallback);
    expect(parseContentDispositionFilename("", fallback)).toBe(fallback);
  });

  it("builds Asia/Ho_Chi_Minh fallback CSV filename", () => {
    // 2026-11-19T18:30:00Z = 2026-11-20 in GMT+7
    const nowMs = Date.parse("2026-11-19T18:30:00Z");
    expect(buildFallbackCsvFilename("audit-logs", nowMs)).toBe(
      "omnibid-audit-logs-20261120.csv"
    );
  });

  it("detects X-Export-Truncated header accurately", () => {
    expect(isExportTruncatedHeader("true")).toBe(true);
    expect(isExportTruncatedHeader(" TRUE ")).toBe(true);
    expect(isExportTruncatedHeader(true)).toBe(true);
    expect(isExportTruncatedHeader("false")).toBe(false);
    expect(isExportTruncatedHeader(undefined)).toBe(false);
    expect(isExportTruncatedHeader(null)).toBe(false);
  });
});
