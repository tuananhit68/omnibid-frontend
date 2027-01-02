import type {
  AdminReviewItem,
  Page,
  ReportReviewTarget,
} from "@/lib/api/contract";
import { ReviewRole, UserRole } from "@/types/enums";
import { requireMockAuth } from "../auth";
import { mockNowIso } from "../db";
import { mockError } from "../errors";
import { paginate } from "./categories";

const MOCK_ADMIN_REVIEWS: AdminReviewItem[] = [
  {
    id: 401,
    orderId: 4,
    reviewerId: 2,
    reviewerName: "Trần Minh Quân",
    revieweeId: 3,
    revieweeName: "Nguyễn Thị Lan Anh",
    reviewRole: ReviewRole.SELLER_TO_BUYER,
    rating: 5,
    comment: "Người mua thanh toán nhanh chóng, xác nhận nhận hàng đúng hạn.",
    editedAt: null,
    isHidden: false,
    hiddenReason: null,
    createdAt: "2026-11-18T09:15:00+07:00",
    updatedAt: "2026-11-18T09:15:00+07:00",
  },
  {
    id: 402,
    orderId: 4,
    reviewerId: 3,
    reviewerName: "Nguyễn Thị Lan Anh",
    revieweeId: 2,
    revieweeName: "Trần Minh Quân",
    reviewRole: ReviewRole.BUYER_TO_SELLER,
    rating: 5,
    comment:
      "Đồng hồ nguyên bản đúng như mô tả, đóng gói cực kỳ cẩn thận và giao nhanh.",
    editedAt: null,
    isHidden: false,
    hiddenReason: null,
    createdAt: "2026-11-18T11:30:00+07:00",
    updatedAt: "2026-11-18T11:30:00+07:00",
  },
  {
    id: 403,
    orderId: 5,
    reviewerId: 4,
    reviewerName: "Lê Hoàng Nam",
    revieweeId: 2,
    revieweeName: "Trần Minh Quân",
    reviewRole: ReviewRole.BUYER_TO_SELLER,
    rating: 1,
    comment: "Nội dung công kích cá nhân không liên quan tới sản phẩm giao dịch.",
    editedAt: "2026-11-19T14:20:00+07:00",
    isHidden: true,
    hiddenReason: "Vi phạm quy tắc ứng xử cộng đồng — ngôn từ công kích.",
    createdAt: "2026-11-19T10:00:00+07:00",
    updatedAt: "2026-11-19T15:00:00+07:00",
  },
];

export function getMockReviewSummaryForReport(
  reviewId: number
): ReportReviewTarget | null {
  const rev = MOCK_ADMIN_REVIEWS.find((r) => r.id === reviewId);
  if (!rev) return null;
  return {
    id: rev.id,
    orderId: rev.orderId,
    reviewerId: rev.reviewerId,
    reviewerName: rev.reviewerName ?? null,
    revieweeId: rev.revieweeId,
    reviewRole: rev.reviewRole,
    rating: rev.rating,
    comment: rev.comment ?? null,
    isHidden: rev.isHidden,
  };
}

export function handleAdminGetReviews(
  authHeader: string | undefined,
  params: URLSearchParams
): Page<AdminReviewItem> {
  requireMockAuth(authHeader, [UserRole.ADMIN]);

  const role = params.get("role") as ReviewRole | null;
  const isHiddenStr = params.get("isHidden");
  const ratingStr = params.get("rating");
  const keyword = (params.get("keyword") ?? "").trim().toLowerCase();
  const orderIdStr = params.get("orderId");
  const revieweeIdStr = params.get("revieweeId");
  const page = Math.max(0, Number(params.get("page") ?? "0") || 0);
  const size = Math.min(100, Math.max(1, Number(params.get("size") ?? "20") || 20));

  const list = MOCK_ADMIN_REVIEWS.filter((r) => {
    if (role && r.reviewRole !== role) return false;
    if (isHiddenStr === "true" && !r.isHidden) return false;
    if (isHiddenStr === "false" && r.isHidden) return false;
    if (ratingStr && r.rating !== Number(ratingStr)) return false;
    if (orderIdStr && r.orderId !== Number(orderIdStr)) return false;
    if (revieweeIdStr && r.revieweeId !== Number(revieweeIdStr)) return false;
    if (keyword) {
      const hay = `${r.comment ?? ""} ${r.reviewerName ?? ""} ${r.revieweeName ?? ""}`.toLowerCase();
      if (!hay.includes(keyword)) return false;
    }
    return true;
  }).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  return paginate(list, page, size);
}

export function handleAdminHideReview(
  reviewId: number,
  authHeader: string | undefined,
  body: Record<string, unknown>
): AdminReviewItem {
  requireMockAuth(authHeader, [UserRole.ADMIN]);
  const rev = MOCK_ADMIN_REVIEWS.find((r) => r.id === reviewId);
  if (!rev) throw mockError("NOT_FOUND", "Không tìm thấy đánh giá.");
  if (rev.isHidden) throw mockError("REVIEW_ALREADY_HIDDEN");

  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (reason.length < 5 || reason.length > 500) {
    throw mockError("VALIDATION_ERROR", "Lý do ẩn đánh giá phải từ 5 đến 500 ký tự.", {
      fields: { reason: "Lý do ẩn đánh giá phải từ 5 đến 500 ký tự." },
    });
  }

  rev.isHidden = true;
  rev.hiddenReason = reason;
  rev.updatedAt = mockNowIso();
  return { ...rev };
}

export function handleAdminRestoreReview(
  reviewId: number,
  authHeader: string | undefined
): AdminReviewItem {
  requireMockAuth(authHeader, [UserRole.ADMIN]);
  const rev = MOCK_ADMIN_REVIEWS.find((r) => r.id === reviewId);
  if (!rev) throw mockError("NOT_FOUND", "Không tìm thấy đánh giá.");
  if (!rev.isHidden) throw mockError("REVIEW_NOT_HIDDEN");

  rev.isHidden = false;
  rev.hiddenReason = null;
  rev.updatedAt = mockNowIso();
  return { ...rev };
}
