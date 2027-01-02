import type { SellerTier } from "@/types/enums";

export type ShopActiveFilter = "" | "true" | "false";

export interface AdminShopsParams {
  keyword?: string;
  isActive?: ShopActiveFilter;
  tier?: SellerTier | "";
  page?: number;
  size?: number;
  sort?: string;
}

export interface DeactivateShopPayload {
  shopId: number;
  reason: string;
}

export interface ReactivateShopPayload {
  shopId: number;
  note?: string;
}
