import { describe, expect, it } from "vitest";
import type { ReviewItem } from "@/lib/api/contract";
import { ReviewRole } from "@/types/enums";
import {
  REVIEW_EDIT_WINDOW_DAYS,
  REVIEW_EDIT_WINDOW_MS,
  canEditReview,
} from "./review-utils";

function makeReview(overrides: Partial<ReviewItem> = {}): ReviewItem {
  return {
    id: 1,
    orderId: 10,
    reviewerId: 3,
    reviewerName: "Nguyễn Thị Lan Anh",
    revieweeId: 2,
    reviewRole: ReviewRole.BUYER_TO_SELLER,
    rating: 5,
    comment: "Rất tốt",
    editedAt: null,
    isHidden: false,
    createdAt: "2026-11-01T10:00:00+07:00",
    updatedAt: "2026-11-01T10:00:00+07:00",
    ...overrides,
  };
}

describe("canEditReview (7-day / 1-edit window)", () => {
  const createdMs = Date.parse("2026-11-01T10:00:00+07:00");

  it("allows editing an unedited, visible review within 7 days", () => {
    const review = makeReview();
    expect(REVIEW_EDIT_WINDOW_DAYS).toBe(7);
    expect(canEditReview(review, createdMs + 1000)).toBe(true);
    expect(canEditReview(review, createdMs + REVIEW_EDIT_WINDOW_MS)).toBe(true);
  });

  it("blocks editing after the 7-day window expires", () => {
    const review = makeReview();
    expect(canEditReview(review, createdMs + REVIEW_EDIT_WINDOW_MS + 1)).toBe(
      false
    );
  });

  it("blocks editing when review has already been edited once", () => {
    const review = makeReview({
      editedAt: "2026-11-02T10:00:00+07:00",
    });
    expect(canEditReview(review, createdMs + 3600_000)).toBe(false);
  });

  it("blocks editing when review is hidden or null", () => {
    expect(canEditReview(makeReview({ isHidden: true }), createdMs + 1000)).toBe(
      false
    );
    expect(canEditReview(null, createdMs)).toBe(false);
    expect(canEditReview(undefined, createdMs)).toBe(false);
  });
});
