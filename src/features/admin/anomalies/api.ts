import { apiRequest } from "@/lib/api/client";
import type { AdminAnomaliesResponse } from "@/lib/api/contract";
import type { AdminAnomaliesParams } from "./types";

export function getAdminAnomalies(
  params: AdminAnomaliesParams = {}
): Promise<AdminAnomaliesResponse> {
  return apiRequest<AdminAnomaliesResponse>({
    url: "/admin/anomalies",
    method: "GET",
    params: {
      type: params.type || undefined,
      minSeverity: params.minSeverity || undefined,
      limit: params.limit ?? 50,
    },
  });
}
