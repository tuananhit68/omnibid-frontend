import { apiRequest } from "@/lib/api/client";
import type { AdminDashboardResponse } from "@/lib/api/contract";

export interface AdminDashboardParams {
  from?: string;
  to?: string;
}

export function getAdminDashboard(
  params: AdminDashboardParams = {}
): Promise<AdminDashboardResponse> {
  return apiRequest<AdminDashboardResponse>({
    url: "/admin/dashboard",
    method: "GET",
    params: {
      from: params.from || undefined,
      to: params.to || undefined,
    },
  });
}
