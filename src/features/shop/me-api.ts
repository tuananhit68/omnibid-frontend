import { apiRequest } from "@/lib/api/client";
import type { ShopBannerResponse, ShopDetail } from "@/lib/api/contract";

export interface UpdateMyShopPayload {
  shopName: string;
  slug?: string;
  description?: string | null;
}

export async function getMyShop(): Promise<ShopDetail> {
  return apiRequest<ShopDetail>({
    method: "GET",
    url: "/me/shop",
  });
}

export async function updateMyShop(
  payload: UpdateMyShopPayload
): Promise<ShopDetail> {
  return apiRequest<ShopDetail>({
    method: "PUT",
    url: "/me/shop",
    data: payload,
  });
}

export async function uploadMyShopBanner(
  file: File
): Promise<ShopBannerResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest<ShopBannerResponse>({
    method: "POST",
    url: "/me/shop/banner",
    data: formData,
  });
}
