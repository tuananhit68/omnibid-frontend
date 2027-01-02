import type { ReviewRole } from "@/types/enums";

export type ReviewHiddenFilter = "" | "true" | "false";

export interface AdminReviewsParams {
  role?: ReviewRole | "";
  isHidden?: ReviewHiddenFilter;
  rating?: number;
  keyword?: string;
  orderId?: number;
  revieweeId?: number;
  page?: number;
  size?: number;
  sort?: string;
}

export interface HideReviewPayload {
  reviewId: number;
  reason: string;
}

export interface RestoreReviewPayload {
  reviewId: number;
  note?: string;
}
