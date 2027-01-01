import type {
  AuctionSummary,
  Page,
  ReviewItem,
  ShopDetail,
  ShopSummary,
  UserReviewsResponse,
} from "@/lib/api/contract";

export type {
  AuctionSummary,
  Page,
  ReviewItem,
  ShopDetail,
  ShopSummary,
  UserReviewsResponse,
};

export type ShopSortOption =
  | "weightedScore,desc"
  | "completedOrdersCount,desc"
  | "createdAt,desc";

export interface ShopListParams {
  keyword?: string;
  sort?: ShopSortOption | string;
  page?: number;
  size?: number;
}

export interface ShopAuctionsParams {
  status?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface ShopReviewsParams {
  page?: number;
  size?: number;
}
