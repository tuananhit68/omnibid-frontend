import { apiRequest } from "@/lib/api/client";
import type {
  AuctionSummary,
  Page,
  ShopDetail,
  ShopSummary,
  UserReviewsResponse,
} from "@/lib/api/contract";
import type {
  ShopAuctionsParams,
  ShopListParams,
  ShopReviewsParams,
} from "./types";

export async function getPublicShops(
  params?: ShopListParams
): Promise<Page<ShopSummary>> {
  const cleanParams: Record<string, string | number> = {};
  if (params) {
    if (params.keyword?.trim()) cleanParams.keyword = params.keyword.trim();
    if (params.sort) cleanParams.sort = params.sort;
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.size !== undefined) cleanParams.size = params.size;
  }

  return apiRequest<Page<ShopSummary>>({
    method: "GET",
    url: "/shops",
    params: cleanParams,
  });
}

export async function getPublicShop(slugOrId: string): Promise<ShopDetail> {
  return apiRequest<ShopDetail>({
    method: "GET",
    url: `/shops/${encodeURIComponent(slugOrId)}`,
  });
}

export async function getShopAuctions(
  slugOrId: string,
  params?: ShopAuctionsParams
): Promise<Page<AuctionSummary>> {
  const cleanParams: Record<string, string | number> = {};
  if (params) {
    if (params.status) cleanParams.status = params.status;
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.size !== undefined) cleanParams.size = params.size;
    if (params.sort) cleanParams.sort = params.sort;
  }

  return apiRequest<Page<AuctionSummary>>({
    method: "GET",
    url: `/shops/${encodeURIComponent(slugOrId)}/auctions`,
    params: cleanParams,
  });
}

export async function getShopReviews(
  slugOrId: string,
  params?: ShopReviewsParams
): Promise<UserReviewsResponse> {
  const cleanParams: Record<string, string | number> = {};
  if (params) {
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.size !== undefined) cleanParams.size = params.size;
  }

  return apiRequest<UserReviewsResponse>({
    method: "GET",
    url: `/shops/${encodeURIComponent(slugOrId)}/reviews`,
    params: cleanParams,
  });
}
