import type {
  AdminReportDetail,
  AdminReportItem,
  Page,
  ReportTargetSummary,
} from "@/lib/api/contract";
import {
  AuctionStatus,
  NotificationType,
  ProductStatus,
  ReportResolveAction,
  ReportStatus,
  UserRole,
} from "@/types/enums";
import { requireMockAuth } from "../auth";
import { getMockDb, mockNowIso, persistMockDb } from "../db";
import { mockError } from "../errors";
import type { MockReport } from "../seed";
import { paginate } from "./categories";
import {
  getMockReviewSummaryForReport,
  handleAdminHideReview,
} from "./admin-reviews";
import {
  getMockShopSummaryForReport,
  handleAdminDeactivateShop,
} from "./admin-shops";

function buildTargets4c(r: MockReport): ReportTargetSummary {
  const db = getMockDb();
  const targets: ReportTargetSummary = {};

  if (r.reportedProductId != null) {
    const p = db.products.find((item) => item.id === r.reportedProductId);
    if (p) {
      const activeAuc = db.auctions.find(
        (a) =>
          a.productId === p.id &&
          (a.status === AuctionStatus.ACTIVE ||
            a.status === AuctionStatus.SCHEDULED)
      );
      targets.product = {
        id: p.id,
        title: p.title,
        status: p.status,
        sellerId: p.sellerId,
        activeAuction: activeAuc
          ? {
              id: activeAuc.id,
              status: activeAuc.status,
              bidCount: db.bids.filter((b) => b.auctionId === activeAuc.id).length,
            }
          : null,
      };
    }
  }

  if (r.reportedUserId != null) {
    const u = db.users.find((item) => item.id === r.reportedUserId);
    if (u) {
      targets.user = {
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        role: u.role,
        status: u.status,
      };
    }
  }

  if (r.reportedOrderId != null) {
    const o = db.orders.find((item) => item.id === r.reportedOrderId);
    if (o) {
      targets.order = {
        id: o.id,
        status: o.status,
        buyerId: o.buyerId,
        sellerId: o.sellerId,
        auctionId: o.auctionId,
      };
    }
  }

  if (r.reportedShopId != null) {
    const shop = getMockShopSummaryForReport(r.reportedShopId);
    if (shop) targets.shop = shop;
  }

  if (r.reportedReviewId != null) {
    const review = getMockReviewSummaryForReport(r.reportedReviewId);
    if (review) targets.review = review;
  }

  return targets;
}

function toItem4c(r: MockReport): AdminReportItem {
  const db = getMockDb();
  const reporter = db.users.find((u) => u.id === r.reporterId);
  return {
    id: r.id,
    reporter: {
      id: r.reporterId,
      fullName: reporter?.fullName ?? `Người dùng #${r.reporterId}`,
    },
    targets: buildTargets4c(r),
    reason: r.reason,
    status: r.status,
    createdAt: r.createdAt,
  };
}

function toDetail4c(r: MockReport): AdminReportDetail {
  const db = getMockDb();
  const resolver =
    r.resolvedById != null
      ? db.users.find((u) => u.id === r.resolvedById)
      : null;
  return {
    ...toItem4c(r),
    adminNote: r.adminNote,
    resolvedBy: resolver
      ? { id: resolver.id, fullName: resolver.fullName }
      : null,
    resolvedAt: r.resolvedAt,
  };
}

export function handleAdminGetReports4c(
  authHeader: string | undefined,
  params: URLSearchParams
): Page<AdminReportItem> {
  requireMockAuth(authHeader, [UserRole.ADMIN]);
  const db = getMockDb();

  const status = params.get("status");
  const targetType = params.get("targetType");
  const sort = params.get("sort") || "createdAt,desc";
  const page = Math.max(0, Number(params.get("page") ?? "0") || 0);
  const size = Math.min(100, Math.max(1, Number(params.get("size") ?? "20") || 20));

  const list = db.reports
    .filter((r) => {
      if (status && r.status !== status) return false;
      if (targetType === "PRODUCT" && r.reportedProductId == null) return false;
      if (targetType === "USER" && r.reportedUserId == null) return false;
      if (targetType === "ORDER" && r.reportedOrderId == null) return false;
      if (targetType === "SHOP" && r.reportedShopId == null) return false;
      if (targetType === "REVIEW" && r.reportedReviewId == null) return false;
      return true;
    })
    .sort((a, b) => {
      const diff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
      return sort === "createdAt,asc" ? diff : -diff;
    });

  return paginate(list.map(toItem4c), page, size);
}

export function handleAdminGetReportDetail4c(
  reportId: number,
  authHeader: string | undefined
): AdminReportDetail {
  requireMockAuth(authHeader, [UserRole.ADMIN]);
  const db = getMockDb();
  const report = db.reports.find((r) => r.id === reportId);
  if (!report) throw mockError("NOT_FOUND", "Không tìm thấy báo cáo vi phạm.");
  return toDetail4c(report);
}

export function handleAdminResolveReport4c(
  reportId: number,
  authHeader: string | undefined,
  body: Record<string, unknown>
): AdminReportDetail {
  const admin = requireMockAuth(authHeader, [UserRole.ADMIN]);
  const db = getMockDb();
  const report = db.reports.find((r) => r.id === reportId);
  if (!report) throw mockError("NOT_FOUND", "Không tìm thấy báo cáo vi phạm.");
  if (report.status !== ReportStatus.PENDING) {
    throw mockError("INVALID_STATUS_TRANSITION", "Báo cáo này đã được xử lý trước đó.");
  }

  const decision = typeof body.decision === "string" ? body.decision.trim() : "";
  const note = typeof body.note === "string" ? body.note.trim() : "";
  const action =
    typeof body.action === "string" && body.action.trim()
      ? (body.action.trim() as ReportResolveAction)
      : ReportResolveAction.NONE;

  if (decision !== ReportStatus.RESOLVED && decision !== ReportStatus.REJECTED) {
    throw mockError("VALIDATION_ERROR", "Quyết định xử lý không hợp lệ.", {
      fields: { decision: "Kết luận phải là Đã xử lý hoặc Bác bỏ." },
    });
  }
  if (!note) {
    throw mockError("VALIDATION_ERROR", "Ghi chú xử lý không được để trống.", {
      fields: { note: "Vui lòng nhập ghi chú xử lý." },
    });
  }
  if (decision === ReportStatus.REJECTED && action !== ReportResolveAction.NONE) {
    throw mockError(
      "VALIDATION_ERROR",
      "Không thể áp dụng hành động xử lý khi bác bỏ báo cáo.",
      { fields: { action: "Chỉ hỗ trợ action khi decision = RESOLVED." } }
    );
  }

  if (decision === ReportStatus.RESOLVED && action !== ReportResolveAction.NONE) {
    if (note.length < 5) {
      throw mockError(
        "VALIDATION_ERROR",
        "Ghi chú xử lý phải có ít nhất 5 ký tự khi kèm hành động nhanh.",
        { fields: { note: "Ghi chú cần tối thiểu 5 ký tự khi kèm hành động nhanh." } }
      );
    }
    const actionReason = note.slice(0, 500);
    if (action === ReportResolveAction.HIDE_REVIEW) {
      if (report.reportedReviewId == null) {
        throw mockError("VALIDATION_ERROR", "Báo cáo này không gắn với đánh giá nào.");
      }
      handleAdminHideReview(report.reportedReviewId, authHeader, { reason: actionReason });
    } else if (action === ReportResolveAction.DEACTIVATE_SHOP) {
      if (report.reportedShopId == null) {
        throw mockError("VALIDATION_ERROR", "Báo cáo này không gắn với cửa hàng nào.");
      }
      handleAdminDeactivateShop(report.reportedShopId, authHeader, { reason: actionReason });
    } else if (action === ReportResolveAction.HIDE_PRODUCT) {
      if (report.reportedProductId == null) {
        throw mockError("VALIDATION_ERROR", "Báo cáo này không gắn với sản phẩm nào.");
      }
      const p = db.products.find((item) => item.id === report.reportedProductId);
      if (p) p.status = ProductStatus.HIDDEN;
    }
  }

  const nowIso = mockNowIso();
  report.status = decision as ReportStatus;
  report.adminNote = note;
  report.resolvedById = admin.id;
  report.resolvedAt = nowIso;

  db.notifications.push({
    id: db.nextIds.notification++,
    userId: report.reporterId,
    type: NotificationType.REPORT_RESOLVED,
    title: `Báo cáo vi phạm REP-${report.id} ${decision === ReportStatus.RESOLVED ? "đã được xử lý" : "đã bị bác bỏ"}`,
    content: `Quản trị viên đã hoàn tất xem xét báo cáo REP-${report.id}. Ghi chú: ${note}`,
    refType: "REPORT",
    refId: report.id,
    isRead: false,
    createdAt: nowIso,
  });

  persistMockDb();
  return toDetail4c(report);
}
