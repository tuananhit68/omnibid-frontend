"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { adminKeys, invalidateAfterShopAction } from "../shared/queryKeys";
import {
  deactivateAdminShop,
  getAdminShopDetail,
  getAdminShops,
  reactivateAdminShop,
} from "./api";
import type { AdminShopsParams } from "./types";

export function useAdminShops(params: AdminShopsParams) {
  return useQuery({
    queryKey: adminKeys.shopList(params as Record<string, unknown>),
    queryFn: () => getAdminShops(params),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}

export function useAdminShopDetail(id: number | null, enabled = true) {
  return useQuery({
    queryKey: adminKeys.shopDetail(id ?? 0),
    queryFn: () => getAdminShopDetail(id as number),
    staleTime: 30_000,
    enabled: enabled && id !== null && Number.isFinite(id) && id > 0,
  });
}

export function useDeactivateAdminShop() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateAdminShop,
    onSuccess: (_data, variables) => {
      void invalidateAfterShopAction(queryClient, variables.shopId);
    },
  });
}

export function useReactivateAdminShop() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reactivateAdminShop,
    onSuccess: (_data, variables) => {
      void invalidateAfterShopAction(queryClient, variables.shopId);
    },
  });
}
