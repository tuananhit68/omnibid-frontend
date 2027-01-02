"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminKeys } from "../shared/queryKeys";
import { getAdminAnomalies } from "./api";
import type { AdminAnomaliesParams } from "./types";

export function useAdminAnomalies(params: AdminAnomaliesParams) {
  return useQuery({
    queryKey: adminKeys.anomalies(params as Record<string, unknown>),
    queryFn: () => getAdminAnomalies(params),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}
