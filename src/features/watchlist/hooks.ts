"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import type {
  AuctionDetail,
  AuctionSummary,
  Page,
  RecommendedAuctionResponse,
  WatchlistToggleResponse,
} from "@/lib/api/contract";
import { ApiError } from "@/lib/api/types";
import { useSession } from "@/lib/auth/session";
import { getErrorMessage } from "@/lib/errors";
import { useToast } from "@/components/ui/Toast";
import { getMyWatchlist, unwatchAuction, watchAuction } from "./api";

export const watchlistKeys = {
  all: ["watchlist"] as const,
  list: (params?: { page?: number; size?: number }) =>
    ["watchlist", "list", params] as const,
};

export function useMyWatchlist(params?: { page?: number; size?: number }) {
  const { isAuthenticated, isAdmin, ready } = useSession();
  return useQuery({
    queryKey: watchlistKeys.list(params),
    queryFn: () => getMyWatchlist(params),
    enabled: ready && isAuthenticated && !isAdmin,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

interface ToggleWatchVars {
  auctionId: number;
  currentlyWatching: boolean;
}

interface ToggleWatchContext {
  snapshots: Array<[QueryKey, unknown]>;
}

function patchAuctionWatchState(
  queryClient: ReturnType<typeof useQueryClient>,
  auctionId: number,
  nextWatching: boolean,
  explicitWatchCount?: number
) {
  const computeCount = (currentCount?: number, currentWatching?: boolean) => {
    if (explicitWatchCount !== undefined) return explicitWatchCount;
    const base = currentCount ?? 0;
    if (Boolean(currentWatching) === nextWatching) return base;
    return nextWatching ? base + 1 : Math.max(0, base - 1);
  };

  queryClient.setQueryData<{ data: AuctionDetail; serverOffsetMs: number }>(
    ["auctions", "detail", auctionId],
    (prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        data: {
          ...prev.data,
          isWatching: nextWatching,
          watchCount: computeCount(prev.data.watchCount, prev.data.isWatching),
        },
      };
    }
  );

  const patchPage = (prev: Page<AuctionSummary> | undefined) => {
    if (!prev || !Array.isArray(prev.content)) return prev;
    let changed = false;
    const nextContent = prev.content.map((item) => {
      if (item.id !== auctionId) return item;
      changed = true;
      return {
        ...item,
        isWatching: nextWatching,
        watchCount: computeCount(item.watchCount, item.isWatching),
      };
    });
    return changed ? { ...prev, content: nextContent } : prev;
  };

  queryClient.setQueriesData<Page<AuctionSummary>>(
    { queryKey: ["auctions", "list"] },
    patchPage
  );
  queryClient.setQueriesData<Page<AuctionSummary>>(
    { queryKey: ["shops", "auctions"] },
    patchPage
  );
  queryClient.setQueriesData<Page<AuctionSummary>>(
    { queryKey: watchlistKeys.all },
    (prev) => {
      if (!prev || !Array.isArray(prev.content)) return prev;
      if (!nextWatching) {
        const filtered = prev.content.filter((item) => item.id !== auctionId);
        if (filtered.length === prev.content.length) return prev;
        const nextTotal = Math.max(0, prev.totalElements - 1);
        return {
          ...prev,
          content: filtered,
          totalElements: nextTotal,
          totalPages: Math.ceil(nextTotal / prev.size),
        };
      }
      return patchPage(prev);
    }
  );

  queryClient.setQueriesData<RecommendedAuctionResponse>(
    { queryKey: ["auctions", "recommended"] },
    (prev) => {
      if (!prev || !Array.isArray(prev.items)) return prev;
      let changed = false;
      const nextItems = prev.items.map((item) => {
        if (item.id !== auctionId) return item;
        changed = true;
        return {
          ...item,
          isWatching: nextWatching,
          watchCount: computeCount(item.watchCount, item.isWatching),
        };
      });
      return changed ? { ...prev, items: nextItems } : prev;
    }
  );
}

export function useToggleWatchlist() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<
    WatchlistToggleResponse,
    unknown,
    ToggleWatchVars,
    ToggleWatchContext
  >({
    mutationFn: ({ auctionId, currentlyWatching }) =>
      currentlyWatching ? unwatchAuction(auctionId) : watchAuction(auctionId),
    onMutate: async ({ auctionId, currentlyWatching }) => {
      const targetKeys: QueryKey[] = [
        ["auctions", "detail", auctionId],
        ["auctions", "list"],
        ["auctions", "recommended"],
        ["shops", "auctions"],
        watchlistKeys.all,
      ];

      const snapshots: Array<[QueryKey, unknown]> = [];
      for (const key of targetKeys) {
        await queryClient.cancelQueries({ queryKey: key });
        snapshots.push(...queryClient.getQueriesData({ queryKey: key }));
      }

      patchAuctionWatchState(queryClient, auctionId, !currentlyWatching);
      return { snapshots };
    },
    onSuccess: (res) => {
      patchAuctionWatchState(
        queryClient,
        res.auctionId,
        res.isWatching,
        res.watchCount
      );
      void queryClient.invalidateQueries({ queryKey: watchlistKeys.all });
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.snapshots) {
        for (const [key, data] of ctx.snapshots) {
          queryClient.setQueryData(key, data);
        }
      }
      const message =
        err instanceof ApiError
          ? getErrorMessage(err.code, err.message)
          : getErrorMessage("INTERNAL_ERROR");
      toast.error(message, "Không thể cập nhật theo dõi");
    },
  });
}
