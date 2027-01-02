"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { adminKeys, invalidateAfterReviewAction } from "../shared/queryKeys";
import { getAdminReviews, hideAdminReview, restoreAdminReview } from "./api";
import type { AdminReviewsParams } from "./types";

export function useAdminReviews(params: AdminReviewsParams) {
  return useQuery({
    queryKey: adminKeys.reviewList(params as Record<string, unknown>),
    queryFn: () => getAdminReviews(params),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}

export function useHideAdminReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: hideAdminReview,
    onSuccess: () => {
      void invalidateAfterReviewAction(queryClient);
    },
  });
}

export function useRestoreAdminReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: restoreAdminReview,
    onSuccess: () => {
      void invalidateAfterReviewAction(queryClient);
    },
  });
}
