"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminKeys } from "../shared/queryKeys";
import { getAdminAuditLogs } from "./api";
import type { AdminAuditLogsParams } from "./types";

export function useAdminAuditLogs(params: AdminAuditLogsParams) {
  return useQuery({
    queryKey: adminKeys.auditLogList(params as Record<string, unknown>),
    queryFn: () => getAdminAuditLogs(params),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}
