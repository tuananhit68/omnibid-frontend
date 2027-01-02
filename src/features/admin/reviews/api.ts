import { apiRequest } from "@/lib/api/client";
import type { AdminReviewItem, Page } from "@/lib/api/contract";
import type {
  AdminReviewsParams,
  HideReviewPayload,
  RestoreReviewPayload,
} from "./types";

export function getAdminReviews(
  params: AdminReviewsParams
): Promise<Page<AdminReviewItem>> {
  const isHiddenParam =
    params.isHidden === "true"
      ? true
      : params.isHidden === "false"
        ? false
        : undefined;

  return apiRequest<Page<AdminReviewItem>>({
    url: "/admin/reviews",
    method: "GET",
    params: {
      role: params.role || undefined,
      isHidden: isHiddenParam,
      rating: params.rating || undefined,
      keyword: params.keyword?.trim() || undefined,
      orderId: params.orderId || undefined,
      revieweeId: params.revieweeId || undefined,
      page: params.page ?? 0,
      size: params.size ?? 20,
      sort: params.sort ?? "createdAt,desc",
    },
  });
}

export function hideAdminReview({
  reviewId,
  reason,
}: HideReviewPayload): Promise<AdminReviewItem> {
  return apiRequest<AdminReviewItem>({
    url: `/admin/reviews/${reviewId}/hide`,
    method: "POST",
    data: { reason },
  });
}

export function restoreAdminReview({
  reviewId,
  note,
}: RestoreReviewPayload): Promise<AdminReviewItem> {
  const trimmed = note?.trim();
  return apiRequest<AdminReviewItem>({
    url: `/admin/reviews/${reviewId}/restore`,
    method: "POST",
    data: trimmed ? { note: trimmed } : {},
  });
}
