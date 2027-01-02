import { handleAdminGetAnomalies } from "./handlers/admin-anomalies";
import { handleAdminGetAuditLogs } from "./handlers/admin-audit-logs";
import { handleAdminGetDashboard } from "./handlers/admin-dashboard";
import { handleAdminExportCsv } from "./handlers/admin-exports";
import { handleUploadChatAttachment } from "./handlers/chat-attachments";
import {
  handleAdminGetSupportConversations,
  handleAdminGetSupportUserThread,
  handleAdminMarkSupportRead,
  handleAdminSearchSupportUsers,
  handleAdminSendSupportMessage,
  handleGetMySupportThread,
  handleMarkMySupportRead,
  handleSendMySupportMessage,
} from "./handlers/support-chat";
import {
  handleAdminGetReportDetail4c,
  handleAdminGetReports4c,
  handleAdminResolveReport4c,
} from "./handlers/admin-reports-4c";
import {
  handleAdminGetReviews,
  handleAdminHideReview,
  handleAdminRestoreReview,
} from "./handlers/admin-reviews";
import {
  handleAdminDeactivateShop,
  handleAdminGetShopDetail,
  handleAdminGetShops,
  handleAdminReactivateShop,
} from "./handlers/admin-shops";

function parseJson(data: unknown): Record<string, unknown> {
  if (!data) return {};
  if (typeof data === "string") {
    try {
      return JSON.parse(data) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof data === "object") return data as Record<string, unknown>;
  return {};
}

export function routeMockRequest4c(
  method: string,
  path: string,
  params: URLSearchParams,
  authHeader: string | undefined,
  rawData?: unknown
): { status: number; data: unknown } | null {
  // Admin Dashboard, Anomalies, Audit Logs & CSV Exports (4c-2)
  if (method === "GET" && path === "/admin/dashboard") {
    return { status: 200, data: handleAdminGetDashboard(authHeader, params) };
  }
  if (method === "GET" && path === "/admin/anomalies") {
    return { status: 200, data: handleAdminGetAnomalies(authHeader, params) };
  }
  if (method === "GET" && path === "/admin/audit-logs") {
    return { status: 200, data: handleAdminGetAuditLogs(authHeader, params) };
  }
  const exportMatch = path.match(/^\/admin\/exports\/([a-z-]+)$/);
  if (method === "GET" && exportMatch) {
    return {
      status: 200,
      data: handleAdminExportCsv(exportMatch[1], authHeader, params),
    };
  }

  // Chat Attachments (V16)
  if (method === "POST" && path === "/chat/attachments") {
    return {
      status: 201,
      data: handleUploadChatAttachment(authHeader, rawData),
    };
  }

  // Support Chat (V15 — 8 endpoints)
  if (method === "GET" && path === "/support-chat/me") {
    return { status: 200, data: handleGetMySupportThread(authHeader, params) };
  }
  if (method === "POST" && path === "/support-chat/me/messages") {
    return {
      status: 201,
      data: handleSendMySupportMessage(authHeader, parseJson(rawData)),
    };
  }
  if (method === "POST" && path === "/support-chat/me/read") {
    return { status: 200, data: handleMarkMySupportRead(authHeader) };
  }
  if (method === "GET" && path === "/admin/support-chat/conversations") {
    return {
      status: 200,
      data: handleAdminGetSupportConversations(authHeader, params),
    };
  }
  if (method === "GET" && path === "/admin/support-chat/users") {
    return {
      status: 200,
      data: handleAdminSearchSupportUsers(authHeader, params),
    };
  }
  const supportUserMsgsMatch = path.match(
    /^\/admin\/support-chat\/users\/(\d+)\/messages$/
  );
  if (supportUserMsgsMatch) {
    const uid = Number(supportUserMsgsMatch[1]);
    if (method === "GET") {
      return {
        status: 200,
        data: handleAdminGetSupportUserThread(uid, authHeader, params),
      };
    }
    if (method === "POST") {
      return {
        status: 201,
        data: handleAdminSendSupportMessage(uid, authHeader, parseJson(rawData)),
      };
    }
  }
  const supportUserReadMatch = path.match(
    /^\/admin\/support-chat\/users\/(\d+)\/read$/
  );
  if (method === "POST" && supportUserReadMatch) {
    return {
      status: 200,
      data: handleAdminMarkSupportRead(Number(supportUserReadMatch[1]), authHeader),
    };
  }

  // Admin Shops
  if (method === "GET" && path === "/admin/shops") {
    return { status: 200, data: handleAdminGetShops(authHeader, params) };
  }
  const shopDetailMatch = path.match(/^\/admin\/shops\/(\d+)$/);
  if (method === "GET" && shopDetailMatch) {
    return {
      status: 200,
      data: handleAdminGetShopDetail(Number(shopDetailMatch[1]), authHeader),
    };
  }
  const shopDeactivateMatch = path.match(/^\/admin\/shops\/(\d+)\/deactivate$/);
  if (method === "POST" && shopDeactivateMatch) {
    return {
      status: 200,
      data: handleAdminDeactivateShop(
        Number(shopDeactivateMatch[1]),
        authHeader,
        parseJson(rawData)
      ),
    };
  }
  const shopReactivateMatch = path.match(/^\/admin\/shops\/(\d+)\/reactivate$/);
  if (method === "POST" && shopReactivateMatch) {
    return {
      status: 200,
      data: handleAdminReactivateShop(
        Number(shopReactivateMatch[1]),
        authHeader
      ),
    };
  }

  // Admin Reviews
  if (method === "GET" && path === "/admin/reviews") {
    return { status: 200, data: handleAdminGetReviews(authHeader, params) };
  }
  const reviewHideMatch = path.match(/^\/admin\/reviews\/(\d+)\/hide$/);
  if (method === "POST" && reviewHideMatch) {
    return {
      status: 200,
      data: handleAdminHideReview(
        Number(reviewHideMatch[1]),
        authHeader,
        parseJson(rawData)
      ),
    };
  }
  const reviewRestoreMatch = path.match(/^\/admin\/reviews\/(\d+)\/restore$/);
  if (method === "POST" && reviewRestoreMatch) {
    return {
      status: 200,
      data: handleAdminRestoreReview(Number(reviewRestoreMatch[1]), authHeader),
    };
  }

  // Admin Reports (nâng cấp hỗ trợ SHOP, REVIEW & resolve quick-action)
  if (method === "GET" && path === "/admin/reports") {
    return { status: 200, data: handleAdminGetReports4c(authHeader, params) };
  }
  const reportDetailMatch = path.match(/^\/admin\/reports\/(\d+)$/);
  if (method === "GET" && reportDetailMatch) {
    return {
      status: 200,
      data: handleAdminGetReportDetail4c(
        Number(reportDetailMatch[1]),
        authHeader
      ),
    };
  }
  const reportResolveMatch = path.match(/^\/admin\/reports\/(\d+)\/resolve$/);
  if (method === "POST" && reportResolveMatch) {
    return {
      status: 200,
      data: handleAdminResolveReport4c(
        Number(reportResolveMatch[1]),
        authHeader,
        parseJson(rawData)
      ),
    };
  }

  return null;
}
