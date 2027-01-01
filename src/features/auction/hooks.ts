"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useAuctionChannel, type AuctionEvent } from "@/lib/ws";
import type {
  AuctionDetail,
  AuctionSummary,
  BidHistoryItem,
  Category,
  Page,
} from "@/lib/api/contract";
import {
  cancelAuction,
  cancelAutoBid,
  createAuction,
  getAuctionBids,
  getAuctionDetailWithMeta,
  getAuctions,
  getCategories,
  getMyAuctions,
  getMyAutoBid,
  getRecommendedAuctions,
  placeBid,
  updateAuction,
  upsertAutoBid,
} from "./api";
import {
  priceHistoryKey,
  syncPriceHistoryOnBidEvent,
} from "./price-history-hooks";
import type {
  AuctionListParams,
  CancelAuctionPayload,
  CreateAuctionPayload,
  MyAuctionsParams,
  PlaceBidRequest,
  UpdateAuctionPayload,
} from "./types";

export const auctionKeys = {
  all: ["auctions"] as const,
  list: (params?: AuctionListParams) => ["auctions", "list", params] as const,
  mine: (params?: MyAuctionsParams) => ["auctions", "mine", params] as const,
  detail: (id: number) => ["auctions", "detail", id] as const,
  bids: (id: number, size = 20) => ["auctions", "bids", id, size] as const,
  myAutoBid: (id: number) => ["auctions", "auto-bid", id] as const,
  recommended: (params?: { limit?: number; seed?: number; userKey?: string }) =>
    ["auctions", "recommended", params] as const,
  categories: ["categories"] as const,
};

export function useRecommendedAuctions(params?: {
  limit?: number;
  seed?: number;
  userKey?: string;
}) {
  return useQuery({
    queryKey: auctionKeys.recommended(params),
    queryFn: () =>
      getRecommendedAuctions({
        limit: params?.limit,
        seed: params?.seed,
      }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useAuctions(
  params?: AuctionListParams,
  initialData?: Page<AuctionSummary> | null
) {
  return useQuery({
    queryKey: auctionKeys.list(params),
    queryFn: () => getAuctions(params),
    initialData: initialData ?? undefined,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useAuctionDetail(
  id: number,
  initialData?: AuctionDetail | null
) {
  return useQuery({
    queryKey: auctionKeys.detail(id),
    queryFn: () => getAuctionDetailWithMeta(id),
    initialData: initialData
      ? { data: initialData, serverOffsetMs: 0 }
      : undefined,
    refetchOnMount: "always",
    enabled: Boolean(id),
  });
}

export function useAuctionBidsInfinite(
  id: number,
  size = 20,
  initialData?: Page<BidHistoryItem> | null
) {
  return useInfiniteQuery({
    queryKey: auctionKeys.bids(id, size),
    queryFn: ({ pageParam }) => getAuctionBids(id, pageParam, size),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.page + 1 < lastPage.totalPages ? lastPage.page + 1 : undefined,
    initialData: initialData
      ? { pages: [initialData], pageParams: [0] }
      : undefined,
    enabled: Boolean(id),
    staleTime: 30_000,
  });
}

export function useCategories(initialData?: Category[] | null) {
  return useQuery({
    queryKey: auctionKeys.categories,
    queryFn: async () => {
      const page = await getCategories(100);
      return page.content;
    },
    initialData: initialData ?? undefined,
    staleTime: 5 * 60 * 1000,
  });
}

export function useMyAuctions(params?: MyAuctionsParams) {
  return useQuery({
    queryKey: auctionKeys.mine(params),
    queryFn: () => getMyAuctions(params),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useCreateAuction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateAuctionPayload) => createAuction(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: auctionKeys.all });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.setQueryData(auctionKeys.detail(created.id), {
        data: created,
        serverOffsetMs: 0,
      });
    },
  });
}

export function useUpdateAuction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateAuctionPayload }) =>
      updateAuction(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData<{ data: AuctionDetail; serverOffsetMs: number }>(
        auctionKeys.detail(updated.id),
        (prev) => ({
          data: updated,
          serverOffsetMs: prev?.serverOffsetMs ?? 0,
        })
      );
      queryClient.invalidateQueries({ queryKey: ["auctions", "mine"] });
      queryClient.invalidateQueries({ queryKey: ["auctions", "list"] });
    },
  });
}

export function useCancelAuction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: CancelAuctionPayload }) =>
      cancelAuction(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData<{ data: AuctionDetail; serverOffsetMs: number }>(
        auctionKeys.detail(updated.id),
        (prev) => ({
          data: updated,
          serverOffsetMs: prev?.serverOffsetMs ?? 0,
        })
      );
      queryClient.invalidateQueries({ queryKey: ["auctions", "mine"] });
      queryClient.invalidateQueries({ queryKey: ["auctions", "list"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function insertBidSorted(
  bids: BidHistoryItem[],
  newBid: BidHistoryItem
): BidHistoryItem[] | null {
  if (bids.some((b) => b.id === newBid.id)) {
    return null;
  }
  return [newBid, ...bids].sort((a, b) =>
    b.amount !== a.amount ? b.amount - a.amount : b.id - a.id
  );
}

export function usePlaceBid() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: PlaceBidRequest) => placeBid(body),
    onSuccess: (res, variables) => {
      const submitted = res.submittedAmount ?? res.amount;
      const isAutoOutbid =
        res.wasAutoOutbid === true ||
        (res.leading === false && res.currentPrice > submitted);
      const nextLeading =
        res.leading !== undefined ? res.leading : !isAutoOutbid;

      queryClient.setQueryData<{ data: AuctionDetail; serverOffsetMs: number }>(
        auctionKeys.detail(variables.auctionId),
        (prev) => {
          if (!prev) return prev;
          if (res.bidCount < prev.data.bidCount) return prev;
          return {
            ...prev,
            data: {
              ...prev.data,
              currentPrice: res.currentPrice,
              bidCount: res.bidCount,
              minNextBid: res.minNextBid,
              endTime: res.endTime ?? prev.data.endTime,
              extensionCount:
                res.extensionCount !== undefined
                  ? res.extensionCount
                  : prev.data.extensionCount,
              viewerIsLeading: nextLeading,
            },
          };
        }
      );

      void queryClient.invalidateQueries({
        queryKey: auctionKeys.detail(variables.auctionId),
      });
      void queryClient.invalidateQueries({
        queryKey: ["auctions", "bids", variables.auctionId],
      });
      void queryClient.invalidateQueries({
        queryKey: auctionKeys.myAutoBid(variables.auctionId),
      });
      void queryClient.invalidateQueries({
        queryKey: priceHistoryKey(variables.auctionId),
      });
    },
  });
}

export function useMyAutoBid(auctionId: number, enabled = true) {
  return useQuery({
    queryKey: auctionKeys.myAutoBid(auctionId),
    queryFn: () => getMyAutoBid(auctionId),
    enabled: enabled && auctionId > 0,
    staleTime: 0,
  });
}

export function useUpsertAutoBid(auctionId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (maxAmount: number) => upsertAutoBid(auctionId, maxAmount),
    onSuccess: (autoBid) => {
      queryClient.setQueryData(auctionKeys.myAutoBid(auctionId), autoBid);
      void queryClient.invalidateQueries({
        queryKey: auctionKeys.detail(auctionId),
      });
      void queryClient.invalidateQueries({
        queryKey: ["auctions", "bids", auctionId],
      });
      void queryClient.invalidateQueries({
        queryKey: priceHistoryKey(auctionId),
      });
    },
  });
}

export function useCancelAutoBid(auctionId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => cancelAutoBid(auctionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: auctionKeys.myAutoBid(auctionId),
      });
      void queryClient.invalidateQueries({
        queryKey: auctionKeys.detail(auctionId),
      });
    },
  });
}

export interface UseAuctionRealtimeCallbacks {
  onBidFlash?: () => void;
  onBidEvent?: (event: AuctionEvent) => void;
  onExtended?: (event: AuctionEvent) => void;
}

/**
 * Subscribe kênh realtime /topic/auctions/{id} và cập nhật cache TanStack Query.
 */
export function useAuctionRealtime(
  auctionId: number,
  callbacks: UseAuctionRealtimeCallbacks = {}
) {
  const queryClient = useQueryClient();
  const callbacksRef = useRef(callbacks);
  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  const handleEvent = useCallback(
    (event: AuctionEvent) => {
      if (event.type === "BID_PLACED") {
        let wasExtended = Boolean(event.wasExtended);
        let accepted = false;
        let isNewer = false;

        queryClient.setQueryData<{ data: AuctionDetail; serverOffsetMs: number }>(
          auctionKeys.detail(auctionId),
          (prev) => {
            if (!prev) return prev;
            if (event.bidCount < prev.data.bidCount) return prev;

            const isNewerBid = event.bidCount > prev.data.bidCount;
            accepted = true;
            isNewer = isNewerBid;

            const prevEndMs = Date.parse(prev.data.endTime);
            const nextEndMs = Date.parse(event.endTime);
            if (
              !Number.isNaN(prevEndMs) &&
              !Number.isNaN(nextEndMs) &&
              nextEndMs > prevEndMs
            ) {
              wasExtended = true;
            }

            const nextExtensionCount =
              event.extensionCount !== undefined
                ? event.extensionCount
                : wasExtended
                  ? (prev.data.extensionCount ?? 0) + 1
                  : prev.data.extensionCount;

            return {
              ...prev,
              data: {
                ...prev.data,
                status: event.status,
                currentPrice: event.currentPrice,
                minNextBid: event.minNextBid,
                bidCount: event.bidCount,
                highestBidderName: event.highestBidderName,
                reserveStatus: event.reserveStatus,
                endTime: event.endTime || prev.data.endTime,
                extensionCount: nextExtensionCount,
              },
            };
          }
        );

        if (!accepted) return;

        syncPriceHistoryOnBidEvent(queryClient, auctionId, event);

        if (event.bid) {
          const newBid = event.bid;
          queryClient.setQueriesData<InfiniteData<Page<BidHistoryItem>>>(
            { queryKey: ["auctions", "bids", auctionId] },
            (prev) => {
              if (!prev || prev.pages.length === 0) return prev;
              const firstPage = prev.pages[0];
              const sortedContent = insertBidSorted(firstPage.content, newBid);
              if (!sortedContent) {
                return prev;
              }
              const updatedFirst: Page<BidHistoryItem> = {
                ...firstPage,
                content: sortedContent,
                totalElements: firstPage.totalElements + 1,
              };
              return {
                ...prev,
                pages: [updatedFirst, ...prev.pages.slice(1)],
              };
            }
          );
        }

        // Luôn refetch nguồn sự thật từ server (viewerIsLeading, myAutoBid, bidHistory)
        void queryClient.invalidateQueries({
          queryKey: auctionKeys.detail(auctionId),
        });
        void queryClient.invalidateQueries({
          queryKey: auctionKeys.myAutoBid(auctionId),
        });
        void queryClient.invalidateQueries({
          queryKey: ["auctions", "bids", auctionId],
        });

        if (isNewer) {
          callbacksRef.current.onBidFlash?.();
        }
        callbacksRef.current.onBidEvent?.(event);
        if (wasExtended) {
          callbacksRef.current.onExtended?.(event);
        }
        return;
      }

      // AUCTION_UPDATED, AUCTION_STARTED, AUCTION_ENDED, AUCTION_CANCELLED -> cập nhật nhanh + refetch chi tiết
      queryClient.setQueryData<{ data: AuctionDetail; serverOffsetMs: number }>(
        auctionKeys.detail(auctionId),
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            data: {
              ...prev.data,
              status: event.status,
              currentPrice: event.currentPrice,
              minNextBid: event.minNextBid,
              bidCount: event.bidCount,
              highestBidderName: event.highestBidderName,
              reserveStatus: event.reserveStatus,
              startTime: event.startTime,
              endTime: event.endTime,
              extensionCount:
                event.extensionCount !== undefined
                  ? event.extensionCount
                  : prev.data.extensionCount,
            },
          };
        }
      );
      void queryClient.invalidateQueries({
        queryKey: auctionKeys.myAutoBid(auctionId),
      });

      queryClient.invalidateQueries({
        queryKey: auctionKeys.detail(auctionId),
      });
    },
    [auctionId, queryClient]
  );

  const handleReconnect = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: auctionKeys.detail(auctionId) });
    queryClient.invalidateQueries({ queryKey: ["auctions", "bids", auctionId] });
    queryClient.invalidateQueries({ queryKey: priceHistoryKey(auctionId) });
  }, [auctionId, queryClient]);

  return useAuctionChannel(auctionId, handleEvent, {
    enabled: Boolean(auctionId),
    onReconnect: handleReconnect,
  });
}
