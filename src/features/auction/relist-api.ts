"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api/client";
import type { AuctionDetail, RelistAuctionRequest } from "@/lib/api/contract";
import { auctionKeys } from "./hooks";

export async function relistAuction(
  auctionId: number,
  payload?: RelistAuctionRequest
): Promise<AuctionDetail> {
  const hasBody = payload && Object.keys(payload).length > 0;
  return apiRequest<AuctionDetail>({
    method: "POST",
    url: `/auctions/${auctionId}/relist`,
    data: hasBody ? payload : undefined,
  });
}

export function useRelistAuction() {
  const queryClient = useQueryClient();
  return useMutation<
    AuctionDetail,
    unknown,
    { auctionId: number; payload?: RelistAuctionRequest }
  >({
    mutationFn: ({ auctionId, payload }) => relistAuction(auctionId, payload),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: auctionKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.setQueryData(auctionKeys.detail(created.id), {
        data: created,
        serverOffsetMs: 0,
      });
    },
  });
}
