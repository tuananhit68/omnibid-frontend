import { apiClient, apiRequest } from "@/lib/api/client";
import type { SavedSearchItem } from "@/lib/api/contract";

export interface CreateSavedSearchPayload {
  label?: string;
  queryText?: string | null;
  categoryId?: number | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  sortBy?: string | null;
}

export async function getMySavedSearches(): Promise<SavedSearchItem[]> {
  return apiRequest<SavedSearchItem[]>({
    method: "GET",
    url: "/me/saved-searches",
  });
}

export async function createSavedSearch(
  payload: CreateSavedSearchPayload
): Promise<SavedSearchItem> {
  return apiRequest<SavedSearchItem>({
    method: "POST",
    url: "/me/saved-searches",
    data: payload,
  });
}

export async function markSavedSearchUsed(
  id: number
): Promise<SavedSearchItem> {
  return apiRequest<SavedSearchItem>({
    method: "POST",
    url: `/me/saved-searches/${id}/use`,
  });
}

export async function deleteSavedSearchApi(id: number): Promise<void> {
  await apiClient.request({
    method: "DELETE",
    url: `/me/saved-searches/${id}`,
  });
}
