"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { ReviewItem } from "@/lib/api/contract";
import type { ReviewRole } from "@/types/enums";
import {
  createOrderReview,
  getOrderReviews,
  getPublicUserReviews,
  updateReview,
  type ReviewPayload,
} from "./api";

export const reviewKeys = {
  all: ["reviews"] as const,
  order: (orderId: number) => ["reviews", "order", orderId] as const,
  user: (
    userId: number,
    params?: { role?: ReviewRole; page?: number; size?: number }
  ) => ["reviews", "user", userId, params] as const,
};

export function useOrderReviews(orderId: number, enabled = true) {
  return useQuery({
    queryKey: reviewKeys.order(orderId),
    queryFn: () => getOrderReviews(orderId),
    enabled: enabled && orderId > 0,
    staleTime: 30_000,
  });
}

export function useCreateOrderReview(orderId: number) {
  const queryClient = useQueryClient();
  return useMutation<ReviewItem, unknown, ReviewPayload>({
    mutationFn: (payload) => createOrderReview(orderId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: reviewKeys.order(orderId) });
      void queryClient.invalidateQueries({ queryKey: ["shops"] });
    },
  });
}

export function useUpdateReview(orderId: number) {
  const queryClient = useQueryClient();
  return useMutation<
    ReviewItem,
    unknown,
    { reviewId: number; payload: ReviewPayload }
  >({
    mutationFn: ({ reviewId, payload }) => updateReview(reviewId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: reviewKeys.order(orderId) });
      void queryClient.invalidateQueries({ queryKey: ["shops"] });
    },
  });
}

export function usePublicUserReviews(
  userId: number,
  params?: { role?: ReviewRole; page?: number; size?: number },
  enabled = true
) {
  return useQuery({
    queryKey: reviewKeys.user(userId, params),
    queryFn: () => getPublicUserReviews(userId, params),
    enabled: enabled && userId > 0,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
