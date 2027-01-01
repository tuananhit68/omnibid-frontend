import { apiRequest } from "@/lib/api/client";
import type {
  OrderReviewsResponse,
  ReviewItem,
  UserReviewsResponse,
} from "@/lib/api/contract";
import { ReviewRole } from "@/types/enums";

export interface ReviewPayload {
  rating: number;
  comment?: string | null;
}

export async function getOrderReviews(
  orderId: number
): Promise<OrderReviewsResponse> {
  return apiRequest<OrderReviewsResponse>({
    method: "GET",
    url: `/orders/${orderId}/reviews`,
  });
}

export async function createOrderReview(
  orderId: number,
  payload: ReviewPayload
): Promise<ReviewItem> {
  return apiRequest<ReviewItem>({
    method: "POST",
    url: `/orders/${orderId}/reviews`,
    data: payload,
  });
}

export async function updateReview(
  reviewId: number,
  payload: ReviewPayload
): Promise<ReviewItem> {
  return apiRequest<ReviewItem>({
    method: "PUT",
    url: `/reviews/${reviewId}`,
    data: payload,
  });
}

export async function getPublicUserReviews(
  userId: number,
  params?: { role?: ReviewRole; page?: number; size?: number }
): Promise<UserReviewsResponse> {
  return apiRequest<UserReviewsResponse>({
    method: "GET",
    url: `/users/${userId}/reviews`,
    params: {
      role: params?.role ?? ReviewRole.SELLER_TO_BUYER,
      page: params?.page ?? 0,
      size: params?.size ?? 10,
    },
  });
}
