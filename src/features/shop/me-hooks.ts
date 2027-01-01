"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ShopBannerResponse, ShopDetail } from "@/lib/api/contract";
import { useSession } from "@/lib/auth/session";
import { shopKeys } from "./hooks";
import {
  getMyShop,
  updateMyShop,
  uploadMyShopBanner,
  type UpdateMyShopPayload,
} from "./me-api";

export const myShopKey = ["me", "shop"] as const;

export function useMyShop() {
  const { isAuthenticated, isAdmin, ready } = useSession();
  return useQuery({
    queryKey: myShopKey,
    queryFn: getMyShop,
    enabled: ready && isAuthenticated && !isAdmin,
    staleTime: 30_000,
  });
}

export function useUpdateMyShop() {
  const queryClient = useQueryClient();
  return useMutation<ShopDetail, unknown, UpdateMyShopPayload>({
    mutationFn: updateMyShop,
    onSuccess: (updated) => {
      queryClient.setQueryData<ShopDetail>(myShopKey, updated);
      void queryClient.invalidateQueries({ queryKey: shopKeys.all });
    },
  });
}

export function useUploadMyShopBanner() {
  const queryClient = useQueryClient();
  return useMutation<ShopBannerResponse, unknown, File>({
    mutationFn: uploadMyShopBanner,
    onSuccess: (res) => {
      queryClient.setQueryData<ShopDetail>(myShopKey, (prev) =>
        prev ? { ...prev, bannerUrl: res.bannerUrl } : prev
      );
      void queryClient.invalidateQueries({ queryKey: shopKeys.all });
    },
  });
}
