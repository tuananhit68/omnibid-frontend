import { apiRequest } from "@/lib/api/client";
import type { AdminAuditLogItem, Page } from "@/lib/api/contract";
import type { AdminAuditLogsParams } from "./types";

export function getAdminAuditLogs(
  params: AdminAuditLogsParams = {}
): Promise<Page<AdminAuditLogItem>> {
  return apiRequest<Page<AdminAuditLogItem>>({
    url: "/admin/audit-logs",
    method: "GET",
    params: {
      adminId: params.adminId || undefined,
      action: params.action?.trim() || undefined,
      targetType: params.targetType?.trim() || undefined,
      targetId: params.targetId || undefined,
      from: params.from || undefined,
      to: params.to || undefined,
      page: params.page ?? 0,
      size: params.size ?? 20,
    },
  });
}
