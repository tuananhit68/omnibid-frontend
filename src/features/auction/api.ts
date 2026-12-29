import { apiClient, apiRequest, apiRequestWithMeta } from "@/lib/api/client";
import type {
  AuctionDetail,
  AuctionSummary,
  AutoBid,
  BidHistoryItem,
  Category,
  MyAuctionItem,
  Page,
  PlaceBidResponse,
  RecommendedAuctionResponse,
} from "@/lib/api/contract";
import type { ApiSuccess } from "@/lib/api/types";
import type {
  AuctionListParams,
  CancelAuctionPayload,
  CreateAuctionPayload,
  MyAuctionsParams,
  PlaceBidRequest,
  UpdateAuctionPayload,
} from "./types";

export async function getAuctions(
  params?: AuctionListParams
): Promise<Page<AuctionSummary>> {
  const cleanParams: Record<string, string | number> = {};
  if (params) {
    if (params.keyword?.trim()) cleanParams.keyword = params.keyword.trim();
    if (params.categoryId !== undefined) cleanParams.categoryId = params.categoryId;
    if (params.minPrice !== undefined && params.minPrice > 0) {
      cleanParams.minPrice = params.minPrice;
    }
    if (params.maxPrice !== undefined && params.maxPrice > 0) {
      cleanParams.maxPrice = params.maxPrice;
    }
    if (params.status) cleanParams.status = params.status;
    if (params.endBefore) cleanParams.endBefore = params.endBefore;
    if (params.sort) cleanParams.sort = params.sort;
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.size !== undefined) cleanParams.size = params.size;
  }

  return apiRequest<Page<AuctionSummary>>({
    method: "GET",
    url: "/auctions",
    params: cleanParams,
  });
}

export async function getCategories(size = 100): Promise<Page<Category>> {
  return apiRequest<Page<Category>>({
    method: "GET",
    url: "/categories",
    params: { page: 0, size },
  });
}

export async function getAuctionDetailWithMeta(
  id: number
): Promise<{ data: AuctionDetail; serverOffsetMs: number }> {
  return apiRequestWithMeta<AuctionDetail>({
    method: "GET",
    url: `/auctions/${id}`,
  });
}

export async function getAuctionBids(
  id: number,
  page = 0,
  size = 10
): Promise<Page<BidHistoryItem>> {
  return apiRequest<Page<BidHistoryItem>>({
    method: "GET",
    url: `/auctions/${id}/bids`,
    params: { page, size, sort: "createdAt,desc" },
  });
}

export async function placeBid(
  body: PlaceBidRequest
): Promise<PlaceBidResponse> {
  return apiRequest<PlaceBidResponse>({
    method: "POST",
    url: `/auctions/${body.auctionId}/bids`,
    data: { amount: body.amount },
  });
}

export async function getMyAuctions(
  params?: MyAuctionsParams
): Promise<Page<MyAuctionItem>> {
  const cleanParams: Record<string, string | number> = {};
  if (params) {
    if (params.status) cleanParams.status = params.status;
    if (params.keyword?.trim()) cleanParams.keyword = params.keyword.trim();
    if (params.page !== undefined) cleanParams.page = params.page;
    if (params.size !== undefined) cleanParams.size = params.size;
    if (params.sort) cleanParams.sort = params.sort;
  }

  return apiRequest<Page<MyAuctionItem>>({
    method: "GET",
    url: "/auctions/mine",
    params: cleanParams,
  });
}

export async function createAuction(
  payload: CreateAuctionPayload
): Promise<AuctionDetail> {
  return apiRequest<AuctionDetail>({
    method: "POST",
    url: "/auctions",
    data: payload,
  });
}

export async function updateAuction(
  id: number,
  payload: UpdateAuctionPayload
): Promise<AuctionDetail> {
  return apiRequest<AuctionDetail>({
    method: "PATCH",
    url: `/auctions/${id}`,
    data: payload,
  });
}

export async function cancelAuction(
  id: number,
  payload: CancelAuctionPayload
): Promise<AuctionDetail> {
  return apiRequest<AuctionDetail>({
    method: "POST",
    url: `/auctions/${id}/cancel`,
    data: payload,
  });
}

export async function trackAuctionView(auctionId: number): Promise<void> {
  try {
    await apiRequest<unknown>({
      method: "POST",
      url: `/auctions/${auctionId}/view`,
    });
  } catch {
    // Nuốt nhẹ lỗi tracking ở nền để không ảnh hưởng trải nghiệm người xem
  }
}

export async function getRecommendedAuctions(params?: {
  limit?: number;
  seed?: number | string;
}): Promise<RecommendedAuctionResponse> {
  const cleanParams: Record<string, string | number> = {};
  if (params?.limit !== undefined) cleanParams.limit = params.limit;
  if (params?.seed !== undefined && params.seed !== "") {
    cleanParams.seed = params.seed;
  }

  return apiRequest<RecommendedAuctionResponse>({
    method: "GET",
    url: "/auctions/recommended",
    params: cleanParams,
  });
}

export async function getMyAutoBid(auctionId: number): Promise<AutoBid | null> {
  const response = await apiClient.request<ApiSuccess<AutoBid | null> | "">({
    method: "GET",
    url: `/auctions/${auctionId}/auto-bid/me`,
  });
  if (response.status === 204 || !response.data) {
    return null;
  }
  if (typeof response.data === "object" && "data" in response.data) {
    return response.data.data ?? null;
  }
  return null;
}

export async function upsertAutoBid(
  auctionId: number,
  maxAmount: number
): Promise<AutoBid> {
  return apiRequest<AutoBid>({
    method: "PUT",
    url: `/auctions/${auctionId}/auto-bid`,
    data: { maxAmount },
  });
}

export async function cancelAutoBid(auctionId: number): Promise<void> {
  await apiClient.request({
    method: "DELETE",
    url: `/auctions/${auctionId}/auto-bid`,
  });
}
