"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ShopDetail } from "@/lib/api/contract";
import {
  getPublicShop,
  getPublicShops,
  getShopAuctions,
  getShopReviews,
} from "./api";
import type {
  ShopAuctionsParams,
  ShopListParams,
  ShopReviewsParams,
} from "./types";

export const shopKeys = {
  all: ["shops"] as const,
  list: (params?: ShopListParams) => ["shops", "list", params] as const,
  detail: (slugOrId: string) => ["shops", "detail", slugOrId] as const,
  auctions: (slugOrId: string, params?: ShopAuctionsParams) =>
    ["shops", "auctions", slugOrId, params] as const,
  reviews: (slugOrId: string, params?: ShopReviewsParams) =>
    ["shops", "reviews", slugOrId, params] as const,
};

export function usePublicShops(params?: ShopListParams) {
  return useQuery({
    queryKey: shopKeys.list(params),
    queryFn: () => getPublicShops(params),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function usePublicShop(
  slugOrId: string,
  initialData?: ShopDetail | null
) {
  return useQuery({
    queryKey: shopKeys.detail(slugOrId),
    queryFn: () => getPublicShop(slugOrId),
    initialData: initialData ?? undefined,
    enabled: Boolean(slugOrId),
    staleTime: 30_000,
  });
}

export function useShopAuctions(
  slugOrId: string,
  params?: ShopAuctionsParams,
  enabled = true
) {
  return useQuery({
    queryKey: shopKeys.auctions(slugOrId, params),
    queryFn: () => getShopAuctions(slugOrId, params),
    placeholderData: keepPreviousData,
    enabled: Boolean(slugOrId) && enabled,
    staleTime: 30_000,
  });
}

export function useShopReviews(
  slugOrId: string,
  params?: ShopReviewsParams,
  enabled = true
) {
  return useQuery({
    queryKey: shopKeys.reviews(slugOrId, params),
    queryFn: () => getShopReviews(slugOrId, params),
    placeholderData: keepPreviousData,
    enabled: Boolean(slugOrId) && enabled,
    staleTime: 30_000,
  });
}
