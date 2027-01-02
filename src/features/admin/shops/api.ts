import { apiRequest } from "@/lib/api/client";
import type {
  AdminShopDetail,
  AdminShopItem,
  Page,
} from "@/lib/api/contract";
import type {
  AdminShopsParams,
  DeactivateShopPayload,
  ReactivateShopPayload,
} from "./types";

export function getAdminShops(
  params: AdminShopsParams
): Promise<Page<AdminShopItem>> {
  const isActiveParam =
    params.isActive === "true"
      ? true
      : params.isActive === "false"
        ? false
        : undefined;

  return apiRequest<Page<AdminShopItem>>({
    url: "/admin/shops",
    method: "GET",
    params: {
      keyword: params.keyword?.trim() || undefined,
      isActive: isActiveParam,
      tier: params.tier || undefined,
      page: params.page ?? 0,
      size: params.size ?? 20,
      sort: params.sort ?? "createdAt,desc",
    },
  });
}

export function getAdminShopDetail(id: number): Promise<AdminShopDetail> {
  return apiRequest<AdminShopDetail>({
    url: `/admin/shops/${id}`,
    method: "GET",
  });
}

export function deactivateAdminShop({
  shopId,
  reason,
}: DeactivateShopPayload): Promise<AdminShopDetail> {
  return apiRequest<AdminShopDetail>({
    url: `/admin/shops/${shopId}/deactivate`,
    method: "POST",
    data: { reason },
  });
}

export function reactivateAdminShop({
  shopId,
  note,
}: ReactivateShopPayload): Promise<AdminShopDetail> {
  const trimmed = note?.trim();
  return apiRequest<AdminShopDetail>({
    url: `/admin/shops/${shopId}/reactivate`,
    method: "POST",
    data: trimmed ? { note: trimmed } : {},
  });
}
