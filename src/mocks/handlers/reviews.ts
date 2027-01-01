import type {
  OrderReviewsResponse,
  ReviewItem,
  UserReviewsResponse,
} from "@/lib/api/contract";
import { OrderStatus, ReviewRole, UserRole } from "@/types/enums";
import { REVIEW_EDIT_WINDOW_MS } from "@/features/review/review-utils";
import { requireMockAuth } from "../auth";
import { getMockDb, maskBidderName, mockNowIso, mockNowMs } from "../db";
import { mockError } from "../errors";
import { paginate } from "./categories";

let nextReviewId = 500;

const MOCK_REVIEWS: ReviewItem[] = [
  {
    id: 401,
    orderId: 4,
    reviewerId: 2,
    reviewerName: "Trần Minh Quân",
    revieweeId: 3,
    reviewRole: ReviewRole.SELLER_TO_BUYER,
    rating: 5,
    comment: "Người mua thanh toán nhanh chóng, xác nhận nhận hàng đúng hạn.",
    editedAt: null,
    isHidden: false,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

export function handleGetOrderReviews(
  orderId: number,
  authHeader: string | undefined
): OrderReviewsResponse {
  const user = requireMockAuth(authHeader, [UserRole.USER, UserRole.ADMIN]);
  const db = getMockDb();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw mockError("NOT_FOUND", "Không tìm thấy đơn hàng");

  const isParticipant = order.buyerId === user.id || order.sellerId === user.id;
  if (user.role !== UserRole.ADMIN && !isParticipant) {
    throw mockError("FORBIDDEN");
  }

  const orderReviews = MOCK_REVIEWS.filter((r) => r.orderId === orderId);
  const myReview =
    orderReviews.find((r) => r.reviewerId === user.id) ?? null;
  const counterpartyReview =
    orderReviews.find((r) => r.reviewerId !== user.id) ?? null;

  const canReview =
    user.role === UserRole.USER &&
    isParticipant &&
    order.status === OrderStatus.COMPLETED &&
    myReview === null;

  return {
    orderId,
    canReview,
    myReview,
    counterpartyReview,
    reviews: orderReviews,
  };
}

export function handleCreateOrderReview(
  orderId: number,
  authHeader: string | undefined,
  body: Record<string, unknown>
): ReviewItem {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const db = getMockDb();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw mockError("NOT_FOUND", "Không tìm thấy đơn hàng");

  const isBuyer = order.buyerId === user.id;
  const isSeller = order.sellerId === user.id;
  if (!isBuyer && !isSeller) {
    throw mockError("FORBIDDEN");
  }

  if (order.status !== OrderStatus.COMPLETED) {
    throw mockError("REVIEW_ORDER_NOT_COMPLETED");
  }

  const already = MOCK_REVIEWS.some(
    (r) => r.orderId === orderId && r.reviewerId === user.id
  );
  if (already) {
    throw mockError("REVIEW_ALREADY_EXISTS");
  }

  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw mockError("VALIDATION_ERROR", "Số sao đánh giá phải từ 1 đến 5");
  }

  const comment =
    typeof body.comment === "string" ? body.comment.trim() || null : null;
  if (comment && comment.length > 1000) {
    throw mockError("VALIDATION_ERROR", "Nhận xét tối đa 1000 ký tự");
  }

  const nowIso = mockNowIso();
  const created: ReviewItem = {
    id: nextReviewId++,
    orderId,
    reviewerId: user.id,
    reviewerName: user.fullName,
    revieweeId: isBuyer ? order.sellerId : order.buyerId,
    reviewRole: isBuyer
      ? ReviewRole.BUYER_TO_SELLER
      : ReviewRole.SELLER_TO_BUYER,
    rating,
    comment,
    editedAt: null,
    isHidden: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  MOCK_REVIEWS.unshift(created);
  return created;
}

export function handleUpdateReview(
  reviewId: number,
  authHeader: string | undefined,
  body: Record<string, unknown>
): ReviewItem {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const review = MOCK_REVIEWS.find((r) => r.id === reviewId);
  if (!review) throw mockError("NOT_FOUND", "Không tìm thấy đánh giá");

  if (review.reviewerId !== user.id) {
    throw mockError("FORBIDDEN");
  }
  if (review.isHidden) {
    throw mockError("REVIEW_HIDDEN_NOT_EDITABLE");
  }
  if (review.editedAt !== null) {
    throw mockError("REVIEW_EDIT_LIMIT_EXCEEDED");
  }
  if (mockNowMs() - Date.parse(review.createdAt) > REVIEW_EDIT_WINDOW_MS) {
    throw mockError("REVIEW_EDIT_WINDOW_EXPIRED");
  }

  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw mockError("VALIDATION_ERROR", "Số sao đánh giá phải từ 1 đến 5");
  }
  const comment =
    typeof body.comment === "string" ? body.comment.trim() || null : null;

  const nowIso = mockNowIso();
  review.rating = rating;
  review.comment = comment;
  review.editedAt = nowIso;
  review.updatedAt = nowIso;
  return { ...review };
}

export function handleGetPublicUserReviews(
  userId: number,
  params: URLSearchParams
): UserReviewsResponse {
  const roleParam = params.get("role") || ReviewRole.SELLER_TO_BUYER;
  const page = Number(params.get("page") ?? "0");
  const size = Number(params.get("size") ?? "10");

  const matched = MOCK_REVIEWS.filter(
    (r) =>
      r.revieweeId === userId &&
      r.reviewRole === roleParam &&
      !r.isHidden
  ).map((r) => ({
    ...r,
    reviewerName: maskBidderName(r.reviewerName),
  }));

  const breakdown: Record<string, number> = {
    "5": 0,
    "4": 0,
    "3": 0,
    "2": 0,
    "1": 0,
  };
  let sum = 0;
  for (const item of matched) {
    breakdown[String(item.rating)] = (breakdown[String(item.rating)] ?? 0) + 1;
    sum += item.rating;
  }

  const ratingCount = matched.length;
  const ratingAvg = ratingCount > 0 ? Number((sum / ratingCount).toFixed(2)) : 0;
  const weightedScore =
    ratingCount > 0
      ? Number(((sum + 3 * 4) / (ratingCount + 3)).toFixed(3))
      : 0;

  return {
    ratingAvg,
    ratingCount,
    weightedScore,
    ratingBreakdown: breakdown,
    reviews: paginate(matched, page, size),
  };
}
