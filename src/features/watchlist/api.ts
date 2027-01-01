import { apiRequest } from "@/lib/api/client";
import type {
  AuctionSummary,
  Page,
  WatchlistToggleResponse,
} from "@/lib/api/contract";

export async function watchAuction(
  auctionId: number
): Promise<WatchlistToggleResponse> {
  return apiRequest<WatchlistToggleResponse>({
    method: "PUT",
    url: `/auctions/${auctionId}/watch`,
  });
}

export async function unwatchAuction(
  auctionId: number
): Promise<WatchlistToggleResponse> {
  return apiRequest<WatchlistToggleResponse>({
    method: "DELETE",
    url: `/auctions/${auctionId}/watch`,
  });
}

export async function getMyWatchlist(params?: {
  page?: number;
  size?: number;
}): Promise<Page<AuctionSummary>> {
  return apiRequest<Page<AuctionSummary>>({
    method: "GET",
    url: "/me/watchlist",
    params: {
      page: params?.page ?? 0,
      size: params?.size ?? 12,
    },
  });
}
