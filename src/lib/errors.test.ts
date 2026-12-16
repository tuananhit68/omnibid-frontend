import { describe, expect, it } from "vitest";
import {
  ERROR_CODES,
  ERROR_MESSAGES,
  getErrorMessage,
  isErrorCode,
} from "@/lib/errors";

describe("ERROR_CODES and ERROR_MESSAGES", () => {
  it("provides a non-empty Vietnamese message for every defined error code", () => {
    // Arrange
    const codes = ERROR_CODES;

    // Act & Assert
    expect(codes).toHaveLength(25);
    for (const code of codes) {
      expect(typeof ERROR_MESSAGES[code]).toBe("string");
      expect(ERROR_MESSAGES[code].trim().length).toBeGreaterThan(0);
    }
  });
});

describe("isErrorCode", () => {
  it("returns true for every known ErrorCode", () => {
    // Arrange & Act & Assert
    for (const code of ERROR_CODES) {
      expect(isErrorCode(code)).toBe(true);
    }
  });

  it("returns false for unknown strings, wrong casing, and non-string values", () => {
    // Arrange
    const invalidInputs: unknown[] = [
      "UNKNOWN_ERROR",
      "",
      "bid_too_low",
      123,
      null,
      undefined,
      {},
      [],
    ];

    // Act & Assert
    for (const input of invalidInputs) {
      expect(isErrorCode(input)).toBe(false);
    }
  });
});

describe("getErrorMessage", () => {
  it("returns mapped Vietnamese message for known codes when backendMessage is omitted", () => {
    // Arrange
    const cases: Array<[(typeof ERROR_CODES)[number], string]> = [
      ["BID_TOO_LOW", ERROR_MESSAGES.BID_TOO_LOW],
      ["ALREADY_LEADING", ERROR_MESSAGES.ALREADY_LEADING],
      ["SELF_BID_NOT_ALLOWED", ERROR_MESSAGES.SELF_BID_NOT_ALLOWED],
      ["UNAUTHORIZED", ERROR_MESSAGES.UNAUTHORIZED],
      ["ORDER_EXPIRED", ERROR_MESSAGES.ORDER_EXPIRED],
      ["NETWORK_ERROR", ERROR_MESSAGES.NETWORK_ERROR],
    ];

    // Act & Assert
    for (const [code, expected] of cases) {
      expect(getErrorMessage(code)).toBe(expected);
    }
  });

  it("returns backendMessage verbatim for VALIDATION_ERROR and INVALID_STATUS_TRANSITION when non-empty", () => {
    // Arrange
    const validationMsg = "Tiêu đề sản phẩm không được để trống.";
    const transitionMsg = "Phiên đã kết thúc, không thể hủy.";

    // Act
    const res1 = getErrorMessage("VALIDATION_ERROR", validationMsg);
    const res2 = getErrorMessage("INVALID_STATUS_TRANSITION", transitionMsg);

    // Assert
    expect(res1).toBe(validationMsg);
    expect(res2).toBe(transitionMsg);
  });

  it("falls back to mapped default message for VALIDATION_ERROR and INVALID_STATUS_TRANSITION when backendMessage is empty or whitespace", () => {
    // Arrange
    const blankMessages = [undefined, "", "   "];

    // Act & Assert
    for (const msg of blankMessages) {
      expect(getErrorMessage("VALIDATION_ERROR", msg)).toBe(
        ERROR_MESSAGES.VALIDATION_ERROR
      );
      expect(getErrorMessage("INVALID_STATUS_TRANSITION", msg)).toBe(
        ERROR_MESSAGES.INVALID_STATUS_TRANSITION
      );
    }
  });

  it("prefers mapped Vietnamese message over backendMessage for other known codes", () => {
    // Arrange
    const code = "BID_TOO_LOW";
    const rawBackendMsg = "Bid amount must be >= 100000";

    // Act
    const result = getErrorMessage(code, rawBackendMsg);

    // Assert
    expect(result).toBe(ERROR_MESSAGES.BID_TOO_LOW);
  });

  it("returns backendMessage when code is unknown or missing and backendMessage is non-empty", () => {
    // Arrange
    const fallbackMessage = "Lỗi tùy chỉnh từ máy chủ.";

    // Act & Assert
    expect(getErrorMessage("UNMAPPED_CODE", fallbackMessage)).toBe(fallbackMessage);
    expect(getErrorMessage(null, fallbackMessage)).toBe(fallbackMessage);
    expect(getErrorMessage(undefined, fallbackMessage)).toBe(fallbackMessage);
    expect(getErrorMessage("", fallbackMessage)).toBe(fallbackMessage);
  });

  it("returns INTERNAL_ERROR message when code is unknown or missing and backendMessage is blank", () => {
    // Arrange & Act & Assert
    expect(getErrorMessage("UNMAPPED_CODE")).toBe(ERROR_MESSAGES.INTERNAL_ERROR);
    expect(getErrorMessage(null, "")).toBe(ERROR_MESSAGES.INTERNAL_ERROR);
    expect(getErrorMessage(undefined, "   ")).toBe(ERROR_MESSAGES.INTERNAL_ERROR);
  });
});
