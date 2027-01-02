import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { UserRole } from "@/types/enums";
import { requireMockAuth } from "../auth";
import { getMockDb, mockNowMs } from "../db";
import { mockError } from "../errors";
import { appendMockAuditLog } from "./admin-audit-logs";

dayjs.extend(utc);
dayjs.extend(timezone);

const SUPPORTED_RESOURCES = new Set([
  "users",
  "auctions",
  "orders",
  "reports",
  "shops",
  "reviews",
  "audit-logs",
]);

function csvCell(val: unknown): string {
  const raw = val == null ? "" : String(val);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function buildCsvText(headers: string[], rows: unknown[][]): string {
  const bom = "\uFEFF";
  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((r) => r.map(csvCell).join(",")),
  ];
  return bom + lines.join("\r\n");
}

export interface MockRawBlobResult {
  __mockRawBlob: true;
  blob: Blob;
  headers: Record<string, string>;
}

export function handleAdminExportCsv(
  resource: string,
  authHeader: string | undefined,
  params: URLSearchParams
): MockRawBlobResult {
  const admin = requireMockAuth(authHeader, [UserRole.ADMIN]);
  const normalized = resource.trim().toLowerCase();
  if (!SUPPORTED_RESOURCES.has(normalized)) {
    throw mockError("VALIDATION_ERROR", `Tài nguyên xuất CSV không hỗ trợ: ${resource}`);
  }

  const from = params.get("from");
  const to = params.get("to");
  if (from && to && from > to) {
    throw mockError(
      "VALIDATION_ERROR",
      "Ngày bắt đầu không được lớn hơn ngày kết thúc"
    );
  }

  const db = getMockDb();
  let csv = "";
  let rowCount = 0;

  if (normalized === "users") {
    const rows = db.users.map((u) => [u.id, u.fullName, u.email, u.role, u.status, u.createdAt]);
    rowCount = rows.length;
    csv = buildCsvText(["ID", "Họ tên", "Email", "Vai trò", "Trạng thái", "Ngày tạo"], rows);
  } else if (normalized === "auctions") {
    const rows = db.auctions.map((a) => [a.id, a.productId, a.status, a.startPrice, a.endTime]);
    rowCount = rows.length;
    csv = buildCsvText(["ID", "Product ID", "Trạng thái", "Giá khởi điểm", "Kết thúc"], rows);
  } else if (normalized === "orders") {
    const rows = db.orders.map((o) => [o.id, o.auctionId, o.finalPrice, o.status, o.createdAt]);
    rowCount = rows.length;
    csv = buildCsvText(["ID", "Phiên", "Giá thắng", "Trạng thái", "Ngày tạo"], rows);
  } else if (normalized === "reports") {
    const rows = db.reports.map((r) => [r.id, r.reporterId, r.status, r.reason, r.createdAt]);
    rowCount = rows.length;
    csv = buildCsvText(["ID", "Người báo cáo", "Trạng thái", "Lý do", "Ngày tạo"], rows);
  } else {
    const rows = [[1, normalized, "Mock export data", dayjs(mockNowMs()).tz("Asia/Ho_Chi_Minh").format("YYYY-MM-DD HH:mm:ss")]];
    rowCount = rows.length;
    csv = buildCsvText(["ID", "Tài nguyên", "Mô tả", "Thời điểm"], rows);
  }

  const datePart = dayjs(mockNowMs()).tz("Asia/Ho_Chi_Minh").format("YYYYMMDD");
  const filename = `omnibid-${normalized}-${datePart}.csv`;

  appendMockAuditLog({
    adminId: admin.id,
    adminName: admin.fullName,
    adminEmail: admin.email,
    action: "CSV_EXPORT",
    targetType: normalized.toUpperCase(),
    targetId: null,
    detail: `rows=${rowCount}, truncated=false`,
  });

  return {
    __mockRawBlob: true,
    blob: new Blob([csv], { type: "text/csv; charset=utf-8" }),
    headers: {
      "content-disposition": `attachment; filename="${filename}"`,
      "x-content-type-options": "nosniff",
      "x-export-truncated": "false",
    },
  };
}
