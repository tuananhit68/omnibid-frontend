"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminKeys } from "../shared/queryKeys";
import {
  getAdminDashboard,
  type AdminDashboardParams,
} from "./dashboard-api";

export function useAdminDashboard(
  params: AdminDashboardParams,
  enabled = true
) {
  return useQuery({
    queryKey: adminKeys.dashboard(params as Record<string, unknown>),
    queryFn: () => getAdminDashboard(params),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
    enabled,
  });
}
