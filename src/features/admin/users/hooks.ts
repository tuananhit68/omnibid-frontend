"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminKeys, invalidateAfterUserAction } from "../shared/queryKeys";
import {
  addAdminUserStrike,
  banAdminUser,
  getAdminUsers,
  getAdminUserStrikes,
  revokeAdminUserStrike,
  unbanAdminUser,
} from "./api";
import type { AdminUsersParams } from "./types";

export function useAdminUsers(params: AdminUsersParams) {
  return useQuery({
    queryKey: adminKeys.userList(params as Record<string, unknown>),
    queryFn: () => getAdminUsers(params),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}

export function useBanAdminUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: banAdminUser,
    onSuccess: () => {
      void invalidateAfterUserAction(queryClient);
    },
  });
}

export function useUnbanAdminUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: unbanAdminUser,
    onSuccess: () => {
      void invalidateAfterUserAction(queryClient);
    },
  });
}

export function useAdminUserStrikes(userId: number) {
  return useQuery({
    queryKey: adminKeys.userStrikes(userId),
    queryFn: () => getAdminUserStrikes(userId),
    enabled: userId > 0,
    staleTime: 15_000,
  });
}

export function useAddAdminUserStrike() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addAdminUserStrike,
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: adminKeys.userStrikes(variables.userId),
      });
      void invalidateAfterUserAction(queryClient);
    },
  });
}

export function useRevokeAdminUserStrike() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: revokeAdminUserStrike,
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: adminKeys.userStrikes(variables.userId),
      });
      void invalidateAfterUserAction(queryClient);
    },
  });
}
