export interface AdminAuditLogsParams {
  adminId?: number;
  action?: string;
  targetType?: string;
  targetId?: number;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}
