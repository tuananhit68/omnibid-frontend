"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SavedSearchItem } from "@/lib/api/contract";
import { ApiError } from "@/lib/api/types";
import { useSession } from "@/lib/auth/session";
import { getErrorMessage } from "@/lib/errors";
import { useToast } from "@/components/ui/Toast";
import {
  createSavedSearch,
  deleteSavedSearchApi,
  getMySavedSearches,
  markSavedSearchUsed,
  type CreateSavedSearchPayload,
} from "./api";
import {
  GUEST_SAVED_SEARCHES_EVENT,
  readGuestSavedSearches,
  removeGuestSavedSearch,
  saveGuestSavedSearch,
  touchGuestSavedSearch,
  type GuestSavedSearch,
} from "./local-storage";
import { buildSavedSearchUrl } from "./utils";

export const savedSearchKeys = {
  all: ["me", "saved-searches"] as const,
};

export interface UnifiedSavedSearchItem {
  id: string | number;
  isGuest: boolean;
  label: string;
  queryText: string | null;
  categoryId: number | null;
  categoryName: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  sortBy: string | null;
}

export function useSavedSearches() {
  const { isAuthenticated, isAdmin, ready } = useSession();
  const queryClient = useQueryClient();
  const toast = useToast();

  const isUser = ready && isAuthenticated && !isAdmin;
  const isGuest = ready && !isAuthenticated;

  const [guestItems, setGuestItems] = useState<GuestSavedSearch[]>([]);

  useEffect(() => {
    if (!isGuest) return;
    const sync = () => setGuestItems(readGuestSavedSearches());
    sync();
    window.addEventListener(GUEST_SAVED_SEARCHES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(GUEST_SAVED_SEARCHES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [isGuest]);

  const serverQuery = useQuery({
    queryKey: savedSearchKeys.all,
    queryFn: getMySavedSearches,
    enabled: isUser,
    staleTime: 30_000,
  });

  const createMutation = useMutation<
    SavedSearchItem,
    unknown,
    CreateSavedSearchPayload
  >({
    mutationFn: createSavedSearch,
    onSuccess: (created) => {
      queryClient.setQueryData<SavedSearchItem[]>(savedSearchKeys.all, (prev) =>
        prev ? [created, ...prev.filter((i) => i.id !== created.id)] : [created]
      );
      void queryClient.invalidateQueries({ queryKey: savedSearchKeys.all });
    },
  });

  const deleteMutation = useMutation<void, unknown, number>({
    mutationFn: deleteSavedSearchApi,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: savedSearchKeys.all });
      const prev = queryClient.getQueryData<SavedSearchItem[]>(
        savedSearchKeys.all
      );
      queryClient.setQueryData<SavedSearchItem[]>(
        savedSearchKeys.all,
        (list) => (list ? list.filter((i) => i.id !== id) : list)
      );
      return { prev };
    },
    onError: (err, _id, ctx) => {
      const previous = (ctx as { prev?: SavedSearchItem[] } | undefined)?.prev;
      if (previous) {
        queryClient.setQueryData(savedSearchKeys.all, previous);
      }
      const msg =
        err instanceof ApiError
          ? getErrorMessage(err.code, err.message)
          : getErrorMessage("INTERNAL_ERROR");
      toast.error(msg, "Không thể xóa bộ lọc");
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: savedSearchKeys.all });
    },
  });

  const items: UnifiedSavedSearchItem[] = useMemo(() => {
    if (isAdmin) return [];
    if (isUser) {
      return (serverQuery.data ?? []).map((item) => ({
        id: item.id,
        isGuest: false,
        label: item.label,
        queryText: item.queryText,
        categoryId: item.categoryId,
        categoryName: item.categoryName,
        minPrice: item.minPrice,
        maxPrice: item.maxPrice,
        sortBy: item.sortBy,
      }));
    }
    if (isGuest) {
      return guestItems.map((item) => ({
        id: item.id,
        isGuest: true,
        label: item.label,
        queryText: item.queryText,
        categoryId: item.categoryId,
        categoryName: item.categoryName,
        minPrice: item.minPrice,
        maxPrice: item.maxPrice,
        sortBy: item.sortBy,
      }));
    }
    return [];
  }, [isAdmin, isUser, isGuest, serverQuery.data, guestItems]);

  const applySearch = useCallback(
    (item: UnifiedSavedSearchItem): string => {
      if (item.isGuest) {
        setGuestItems(touchGuestSavedSearch(String(item.id)));
      } else {
        void markSavedSearchUsed(Number(item.id))
          .then(() => {
            void queryClient.invalidateQueries({
              queryKey: savedSearchKeys.all,
            });
          })
          .catch(() => {
            // Không chặn điều hướng nếu ghi nhận lượt dùng gặp lỗi mạng
          });
      }
      return buildSavedSearchUrl(item);
    },
    [queryClient]
  );

  const deleteSearch = useCallback(
    (item: UnifiedSavedSearchItem) => {
      if (item.isGuest) {
        setGuestItems(removeGuestSavedSearch(String(item.id)));
        toast.success("Đã xóa bộ lọc tìm kiếm.");
        return;
      }
      deleteMutation.mutate(Number(item.id));
    },
    [deleteMutation, toast]
  );

  const saveSearch = useCallback(
    async (
      payload: CreateSavedSearchPayload & { categoryName?: string | null }
    ) => {
      if (isGuest) {
        const next = saveGuestSavedSearch(payload);
        setGuestItems(next);
        return;
      }
      await createMutation.mutateAsync({
        label: payload.label,
        queryText: payload.queryText,
        categoryId: payload.categoryId,
        minPrice: payload.minPrice,
        maxPrice: payload.maxPrice,
        sortBy: payload.sortBy,
      });
    },
    [isGuest, createMutation]
  );

  return {
    items,
    isGuest,
    isAdmin,
    isLoading: isUser && serverQuery.isLoading,
    isSaving: createMutation.isPending,
    deletingId: deleteMutation.isPending
      ? (deleteMutation.variables ?? null)
      : null,
    applySearch,
    deleteSearch,
    saveSearch,
  };
}
