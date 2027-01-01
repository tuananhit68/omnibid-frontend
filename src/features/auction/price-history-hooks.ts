"use client";

import { useQuery, type QueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api/client";
import type {
  AuctionEvent,
  PriceHistoryPoint,
  PriceHistoryResponse,
} from "@/lib/api/contract";

export const priceHistoryKey = (auctionId: number) =>
  ["auctions", "price-history", auctionId] as const;

export async function getAuctionPriceHistory(
  auctionId: number
): Promise<PriceHistoryResponse> {
  return apiRequest<PriceHistoryResponse>({
    method: "GET",
    url: `/auctions/${auctionId}/price-history`,
  });
}

export function useAuctionPriceHistory(auctionId: number) {
  return useQuery({
    queryKey: priceHistoryKey(auctionId),
    queryFn: () => getAuctionPriceHistory(auctionId),
    enabled: auctionId > 0,
    staleTime: 30_000,
  });
}

/**
 * Đồng bộ cache biểu đồ giá khi nhận sự kiện WebSocket BID_PLACED:
 * - Nếu dữ liệu đang là lấy mẫu (sampled = true) → refetch từ server.
 * - Ngược lại → nối trực tiếp điểm mới vào cuối mảng points.
 */
export function syncPriceHistoryOnBidEvent(
  queryClient: QueryClient,
  auctionId: number,
  event: AuctionEvent
): void {
  const key = priceHistoryKey(auctionId);
  const existing = queryClient.getQueryData<PriceHistoryResponse>(key);
  if (!existing) return;

  if (existing.sampled) {
    void queryClient.invalidateQueries({ queryKey: key });
    return;
  }

  queryClient.setQueryData<PriceHistoryResponse>(key, (prev) => {
    if (!prev) return prev;
    if (event.bidCount < prev.totalBidCount) return prev;

    const existingPoints = prev.points ?? [];
    const lastPoint = existingPoints[existingPoints.length - 1];
    const bidAmount = event.bid?.amount ?? event.currentPrice;
    const bidCreatedAt = event.bid?.createdAt ?? event.createdAt;

    if (
      lastPoint &&
      lastPoint.seq === event.bidCount &&
      lastPoint.amount === bidAmount
    ) {
      return prev;
    }

    const basePoints: PriceHistoryPoint[] =
      existingPoints.length === 0
        ? [
            {
              seq: 0,
              amount: prev.startingPrice,
              delta: 0,
              createdAt: prev.startTime,
              isAuto: false,
              maskedBidder: null,
            },
          ]
        : existingPoints;

    const prevAmount =
      basePoints[basePoints.length - 1]?.amount ?? prev.startingPrice;
    const nextPoint: PriceHistoryPoint = {
      seq: event.bidCount,
      amount: bidAmount,
      delta: Math.max(0, bidAmount - prevAmount),
      createdAt: bidCreatedAt,
      isAuto: Boolean(event.bid?.isAuto),
      maskedBidder: event.bid?.bidderName ?? event.highestBidderName ?? null,
    };

    return {
      ...prev,
      currentPrice: event.currentPrice,
      endTime: event.endTime || prev.endTime,
      extensionCount:
        event.extensionCount !== undefined
          ? event.extensionCount
          : prev.extensionCount,
      totalBidCount: Math.max(prev.totalBidCount, event.bidCount),
      points: [...basePoints, nextPoint],
    };
  });
}
