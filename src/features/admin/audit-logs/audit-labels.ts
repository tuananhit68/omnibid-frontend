const ACTION_LABELS: Record<string, string> = {
  USER_BAN: "Khóa tài khoản",
  USER_UNBAN: "Mở khóa tài khoản",
  USER_STRIKE_CREATE: "Ghi cảnh cáo",
  USER_STRIKE_REVOKE: "Thu hồi cảnh cáo",
  PRODUCT_HIDE: "Ẩn sản phẩm",
  AUCTION_CANCEL: "Hủy phiên đấu giá",
  ORDER_CANCEL: "Hủy đơn hàng",
  REPORT_RESOLVE: "Xử lý báo cáo",
  SHOP_DEACTIVATE: "Tạm khóa cửa hàng",
  SHOP_REACTIVATE: "Mở lại cửa hàng",
  REVIEW_HIDE: "Ẩn đánh giá",
  REVIEW_RESTORE: "Khôi phục đánh giá",
  CATEGORY_CREATE: "Tạo danh mục",
  CATEGORY_UPDATE: "Cập nhật danh mục",
  CATEGORY_DELETE: "Xóa danh mục",
  CSV_EXPORT: "Xuất tệp CSV",
};

const TARGET_TYPE_LABELS: Record<string, string> = {
  USER: "Người dùng",
  USERS: "Người dùng",
  PRODUCT: "Sản phẩm",
  AUCTION: "Phiên đấu giá",
  AUCTIONS: "Phiên đấu giá",
  ORDER: "Đơn hàng",
  ORDERS: "Đơn hàng",
  REPORT: "Báo cáo",
  REPORTS: "Báo cáo",
  SHOP: "Cửa hàng",
  SHOPS: "Cửa hàng",
  REVIEW: "Đánh giá",
  REVIEWS: "Đánh giá",
  CATEGORY: "Danh mục",
  "AUDIT-LOGS": "Nhật ký hệ thống",
};

export const AUDIT_ACTION_OPTIONS = [
  { value: "", label: "Tất cả hành động" },
  ...Object.entries(ACTION_LABELS).map(([value, label]) => ({ value, label })),
];

export const AUDIT_TARGET_TYPE_OPTIONS = [
  { value: "", label: "Tất cả đối tượng" },
  { value: "USER", label: "Người dùng" },
  { value: "SHOP", label: "Cửa hàng" },
  { value: "PRODUCT", label: "Sản phẩm" },
  { value: "AUCTION", label: "Phiên đấu giá" },
  { value: "ORDER", label: "Đơn hàng" },
  { value: "REVIEW", label: "Đánh giá" },
  { value: "REPORT", label: "Báo cáo" },
  { value: "CATEGORY", label: "Danh mục" },
];

export function getAuditActionLabel(action: string): string {
  return ACTION_LABELS[action.toUpperCase()] ?? action;
}

export function getAuditTargetTypeLabel(targetType: string): string {
  return TARGET_TYPE_LABELS[targetType.toUpperCase()] ?? targetType;
}

export function getAuditTargetHref(
  targetType: string,
  targetId?: number | null
): string | null {
  const upper = targetType.toUpperCase();
  if (upper === "USER" && targetId) return `/admin/users/${targetId}`;
  if (upper === "PRODUCT" && targetId) return `/admin/products/${targetId}`;
  if (upper === "AUCTION" && targetId) return `/admin/auctions/${targetId}`;
  if (upper === "ORDER" && targetId) return `/admin/orders/${targetId}`;
  if (upper === "REPORT" && targetId) return `/admin/reports/${targetId}`;
  if (upper === "SHOP" || upper === "SHOPS") return "/admin/shops";
  if (upper === "REVIEW" || upper === "REVIEWS") return "/admin/reviews";
  if (upper === "CATEGORY") return "/admin/categories";
  if (upper === "USERS") return "/admin/users";
  if (upper === "AUCTIONS") return "/admin/auctions";
  if (upper === "ORDERS") return "/admin/orders";
  if (upper === "REPORTS") return "/admin/reports";
  return null;
}
