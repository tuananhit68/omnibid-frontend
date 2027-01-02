import { describe, expect, it } from "vitest";
import type { ReportTargetSummary } from "@/lib/api/contract";
import { ProductStatus, ReportResolveAction, ReviewRole } from "@/types/enums";
import {
  adminModerationReasonSchema,
  getAllowedResolveActions,
  resolveReportSchema,
} from "./schemas";

describe("getAllowedResolveActions", () => {
  it("returns only NONE when no actionable target exists or targets are already moderated", () => {
    const emptyTargets: ReportTargetSummary = {};
    expect(getAllowedResolveActions(emptyTargets)).toEqual([
      ReportResolveAction.NONE,
    ]);

    const alreadyModerated: ReportTargetSummary = {
      shop: {
        id: 2,
        shopName: "Shop A",
        slug: "shop-a",
        ownerId: 2,
        isActive: false,
      },
      review: {
        id: 10,
        orderId: 5,
        reviewerId: 3,
        reviewerName: "Lan Anh",
        revieweeId: 2,
        reviewRole: ReviewRole.BUYER_TO_SELLER,
        rating: 1,
        comment: "Spam",
        isHidden: true,
      },
      product: {
        id: 7,
        title: "SP",
        status: ProductStatus.HIDDEN,
        sellerId: 2,
        activeAuction: null,
      },
    };
    expect(getAllowedResolveActions(alreadyModerated)).toEqual([
      ReportResolveAction.NONE,
    ]);
  });

  it("returns matching quick-actions for active shop, visible review, and available product", () => {
    const targets: ReportTargetSummary = {
      shop: {
        id: 2,
        shopName: "Shop A",
        slug: "shop-a",
        ownerId: 2,
        isActive: true,
      },
      review: {
        id: 10,
        orderId: 5,
        reviewerId: 3,
        reviewerName: "Lan Anh",
        revieweeId: 2,
        reviewRole: ReviewRole.BUYER_TO_SELLER,
        rating: 1,
        comment: "Vi phạm",
        isHidden: false,
      },
      product: {
        id: 7,
        title: "SP",
        status: ProductStatus.AVAILABLE,
        sellerId: 2,
        activeAuction: null,
      },
    };

    expect(getAllowedResolveActions(targets)).toEqual([
      ReportResolveAction.NONE,
      ReportResolveAction.HIDE_REVIEW,
      ReportResolveAction.DEACTIVATE_SHOP,
      ReportResolveAction.HIDE_PRODUCT,
    ]);
  });
});

describe("resolveReportSchema & adminModerationReasonSchema", () => {
  it("accepts short note when action is NONE, requires 5-500 chars when action !== NONE", () => {
    expect(
      resolveReportSchema.safeParse({
        decision: "RESOLVED",
        action: ReportResolveAction.NONE,
        note: "OK",
      }).success
    ).toBe(true);

    const tooShort = resolveReportSchema.safeParse({
      decision: "RESOLVED",
      action: ReportResolveAction.HIDE_REVIEW,
      note: "1234",
    });
    expect(tooShort.success).toBe(false);

    const tooLong = resolveReportSchema.safeParse({
      decision: "RESOLVED",
      action: ReportResolveAction.DEACTIVATE_SHOP,
      note: "a".repeat(501),
    });
    expect(tooLong.success).toBe(false);

    const validAction = resolveReportSchema.safeParse({
      decision: "RESOLVED",
      action: ReportResolveAction.DEACTIVATE_SHOP,
      note: "Vi phạm chính sách gian hàng nhiều lần.",
    });
    expect(validAction.success).toBe(true);
  });

  it("rejects quick-action when decision is REJECTED", () => {
    const res = resolveReportSchema.safeParse({
      decision: "REJECTED",
      action: ReportResolveAction.HIDE_REVIEW,
      note: "Không đủ căn cứ xử lý báo cáo này.",
    });
    expect(res.success).toBe(false);
  });

  it("enforces 5-500 trimmed chars for adminModerationReasonSchema", () => {
    expect(adminModerationReasonSchema.safeParse("  abc  ").success).toBe(false);
    expect(adminModerationReasonSchema.safeParse("  12345  ").success).toBe(true);
    expect(adminModerationReasonSchema.safeParse("x".repeat(500)).success).toBe(
      true
    );
    expect(adminModerationReasonSchema.safeParse("x".repeat(501)).success).toBe(
      false
    );
  });
});
