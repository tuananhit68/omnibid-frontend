import type { AdminAuditLogItem, Page } from "@/lib/api/contract";
import { UserRole } from "@/types/enums";
import { requireMockAuth } from "../auth";
import { mockNowIso } from "../db";
import { paginate } from "./categories";

let nextAuditId = 900;

const MOCK_AUDIT_LOGS: AdminAuditLogItem[] = [
  {
    id: 801,
    adminId: 1,
    adminName: "Quản trị viên hệ thống",
    adminEmail: "admin@omnibid.vn",
    action: "REVIEW_HIDE",
    targetType: "REVIEW",
    targetId: 403,
    detail: "Vi phạm quy tắc ứng xử cộng đồng — ngôn từ công kích.",
    createdAt: "2026-11-19T15:00:00+07:00",
  },
  {
    id: 802,
    adminId: 1,
    adminName: "Quản trị viên hệ thống",
    adminEmail: "admin@omnibid.vn",
    action: "REPORT_RESOLVE",
    targetType: "REPORT",
    targetId: 1,
    detail: "decision=RESOLVED, action=NONE, note=Đã xác minh thông tin giao dịch.",
    createdAt: "2026-11-20T10:25:00+07:00",
  },
  {
    id: 803,
    adminId: 1,
    adminName: "Quản trị viên hệ thống",
    adminEmail: "admin@omnibid.vn",
    action: "SHOP_DEACTIVATE",
    targetType: "SHOP",
    targetId: 4,
    detail: "Tạm kiểm tra thông tin cửa hàng theo phản ánh người mua.",
    createdAt: "2026-11-21T08:40:00+07:00",
  },
];

export function appendMockAuditLog(entry: {
  adminId: number;
  adminName: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: number | null;
  detail: string;
}): void {
  MOCK_AUDIT_LOGS.unshift({
    id: nextAuditId++,
    ...entry,
    createdAt: mockNowIso(),
  });
}

export function handleAdminGetAuditLogs(
  authHeader: string | undefined,
  params: URLSearchParams
): Page<AdminAuditLogItem> {
  requireMockAuth(authHeader, [UserRole.ADMIN]);

  const adminIdStr = params.get("adminId");
  const action = (params.get("action") ?? "").trim().toUpperCase();
  const targetType = (params.get("targetType") ?? "").trim().toUpperCase();
  const targetIdStr = params.get("targetId");
  const from = params.get("from");
  const to = params.get("to");
  const page = Math.max(0, Number(params.get("page") ?? "0") || 0);
  const size = Math.min(100, Math.max(1, Number(params.get("size") ?? "20") || 20));

  const filtered = MOCK_AUDIT_LOGS.filter((log) => {
    if (adminIdStr && log.adminId !== Number(adminIdStr)) return false;
    if (action && log.action.toUpperCase() !== action) return false;
    if (targetType && log.targetType.toUpperCase() !== targetType) return false;
    if (targetIdStr && log.targetId !== Number(targetIdStr)) return false;
    const datePart = log.createdAt.slice(0, 10);
    if (from && datePart < from) return false;
    if (to && datePart > to) return false;
    return true;
  }).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  return paginate(filtered, page, size);
}
