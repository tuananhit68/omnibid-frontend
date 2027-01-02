import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { apiClient, ensureValidAccessToken } from "@/lib/api/client";
import { ApiError } from "@/lib/api/types";
import { getErrorMessage, isErrorCode } from "@/lib/errors";

dayjs.extend(utc);
dayjs.extend(timezone);

export const ADMIN_DISPLAY_TIMEZONE = "Asia/Ho_Chi_Minh";

export type AdminExportResource =
  | "users"
  | "auctions"
  | "orders"
  | "reports"
  | "shops"
  | "reviews"
  | "audit-logs";

export interface AdminCsvExportParams {
  from?: string;
  to?: string;
  status?: string;
  keyword?: string;
}

export interface CsvExportDownloadResult {
  filename: string;
  truncated: boolean;
}

/**
 * Chuẩn hóa tên file an toàn, loại bỏ ký tự đường dẫn và ký tự điều khiển.
 */
export function sanitizeExportFilename(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/[\\/\0<>:"|?*\r\n]+/g, "_")
    .trim();
  if (!cleaned || cleaned === "." || cleaned === "..") return null;
  return cleaned;
}

export function buildFallbackCsvFilename(
  resource: AdminExportResource,
  nowMs: number = Date.now()
): string {
  const datePart = dayjs(nowMs).tz(ADMIN_DISPLAY_TIMEZONE).format("YYYYMMDD");
  return `omnibid-${resource}-${datePart}.csv`;
}

/**
 * Parse tên file từ header `Content-Disposition` (hỗ trợ cả `filename*=` RFC 5987 và `filename=`).
 */
export function parseContentDispositionFilename(
  headerValue: string | null | undefined,
  fallbackFilename: string
): string {
  if (!headerValue) return fallbackFilename;

  // Ưu tiên RFC 5987: filename*=UTF-8''...
  const rfc5987Match = headerValue.match(
    /filename\*\s*=\s*(?:UTF-8''|utf-8'')([^;\r\n]+)/i
  );
  if (rfc5987Match?.[1]) {
    try {
      const decoded = decodeURIComponent(rfc5987Match[1].trim());
      const safe = sanitizeExportFilename(decoded);
      if (safe) return safe;
    } catch {
      // Bỏ qua nếu percent-encoding không hợp lệ
    }
  }

  const quotedMatch = headerValue.match(/filename\s*=\s*"([^"]+)"/i);
  if (quotedMatch?.[1]) {
    const safe = sanitizeExportFilename(quotedMatch[1]);
    if (safe) return safe;
  }

  const plainMatch = headerValue.match(/filename\s*=\s*([^;\r\n]+)/i);
  if (plainMatch?.[1]) {
    const safe = sanitizeExportFilename(plainMatch[1]);
    if (safe) return safe;
  }

  return fallbackFilename;
}

export function isExportTruncatedHeader(
  headerValue: string | boolean | null | undefined
): boolean {
  if (typeof headerValue === "boolean") return headerValue;
  if (typeof headerValue !== "string") return false;
  return headerValue.trim().toLowerCase() === "true";
}

function readHeaderCaseInsensitive(
  headers: Record<string, unknown> | undefined,
  name: string
): string | undefined {
  if (!headers) return undefined;
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target && typeof v === "string") {
      return v;
    }
  }
  return undefined;
}

async function parseErrorMessageFromBlob(err: unknown): Promise<string> {
  if (err instanceof ApiError) {
    return getErrorMessage(err.code, err.message);
  }
  const maybeResponse = (
    err as { response?: { data?: unknown; status?: number } } | null
  )?.response;
  if (maybeResponse?.data instanceof Blob) {
    try {
      const text = await maybeResponse.data.text();
      const parsed = JSON.parse(text) as {
        error?: { code?: string; message?: string };
      };
      const code = parsed?.error?.code;
      const msg = parsed?.error?.message;
      if (code && isErrorCode(code)) {
        return getErrorMessage(code, msg);
      }
      if (msg) return msg;
    } catch {
      // Fallback sang thông điệp chung
    }
  }
  return getErrorMessage("INTERNAL_ERROR");
}

export async function downloadAdminCsv(
  resource: AdminExportResource,
  params: AdminCsvExportParams = {}
): Promise<CsvExportDownloadResult> {
  await ensureValidAccessToken();

  try {
    const response = await apiClient.request<Blob>({
      url: `/admin/exports/${resource}`,
      method: "GET",
      params: {
        from: params.from || undefined,
        to: params.to || undefined,
        status: params.status || undefined,
        keyword: params.keyword?.trim() || undefined,
      },
      responseType: "blob",
      headers: {
        Accept: "text/csv, application/json",
      },
    });

    const headers = response.headers as Record<string, unknown> | undefined;
    const fallbackFilename = buildFallbackCsvFilename(resource);
    const filename = parseContentDispositionFilename(
      readHeaderCaseInsensitive(headers, "content-disposition"),
      fallbackFilename
    );
    const truncated = isExportTruncatedHeader(
      readHeaderCaseInsensitive(headers, "x-export-truncated")
    );

    const blob =
      response.data instanceof Blob
        ? response.data
        : new Blob([String(response.data ?? "")], {
            type: "text/csv; charset=utf-8",
          });

    const url = URL.createObjectURL(blob);
    try {
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    return { filename, truncated };
  } catch (err) {
    const message = await parseErrorMessageFromBlob(err);
    throw new Error(message);
  }
}
