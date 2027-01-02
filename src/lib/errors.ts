/**
 * OmniBid v4 — ErrorCode (65 mã đồng bộ Backend V16 + NETWORK_ERROR nội bộ)
 */

export const ERROR_CODES = [
  "VALIDATION_ERROR",
  "INVALID_IMAGE",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "ACCOUNT_BANNED",
  "NOT_FOUND",
  "AUCTION_NOT_ACTIVE",
  "BID_TOO_LOW",
  "ALREADY_LEADING",
  "SELF_BID_NOT_ALLOWED",
  "AUCTION_NOT_EDITABLE",
  "CANNOT_CANCEL",
  "PRODUCT_NOT_AVAILABLE",
  "PRODUCT_NOT_EDITABLE",
  "INVALID_STATUS_TRANSITION",
  "CANNOT_BAN_ADMIN",
  "CANNOT_STRIKE_ADMIN",
  "STRIKE_ALREADY_REVOKED",
  "CATEGORY_IN_USE",
  "ORDER_EXPIRED",
  "ORDER_CANCELLED",
  "CONFLICT",
  "PAYLOAD_TOO_LARGE",
  "TOO_MANY_REQUESTS",
  "INTERNAL_ERROR",
  "IMAGE_UPLOAD_FAILED",
  "NETWORK_ERROR",
  "EMAIL_NOT_VERIFIED",
  "OAUTH_EMAIL_CONFLICT_UNVERIFIED",
  "INVALID_OTP",
  "OTP_EXPIRED",
  "OTP_MAX_ATTEMPTS",
  "INVALID_GOOGLE_TOKEN",
  "EMAIL_ALREADY_VERIFIED",
  "PASSWORD_ALREADY_SET",
  "INVALID_OR_EXPIRED_OTP",
  "SERVICE_UNAVAILABLE",
  "CUSTOM_CATEGORY_NAME_REQUIRED",
  "INVALID_CUSTOM_CATEGORY_NAME",
  "SYSTEM_CATEGORY_CANNOT_BE_DELETED",
  "SYSTEM_CATEGORY_SLUG_IMMUTABLE",
  "CATEGORY_HAS_CHILDREN",
  "CATEGORY_MAX_DEPTH_EXCEEDED",
  "CATEGORY_INVALID_PARENT",
  "CATEGORY_NOT_LEAF",
  "SYSTEM_CATEGORY_HIERARCHY_NOT_ALLOWED",
  "SELF_WATCH_NOT_ALLOWED",
  "SHOP_SLUG_ALREADY_EXISTS",
  "REVIEW_ORDER_NOT_COMPLETED",
  "REVIEW_ALREADY_EXISTS",
  "REVIEW_EDIT_LIMIT_EXCEEDED",
  "REVIEW_EDIT_WINDOW_EXPIRED",
  "REVIEW_HIDDEN_NOT_EDITABLE",
  "AUCTION_NOT_WATCHABLE",
  "AUCTION_NOT_RELISTABLE",
  "SAVED_SEARCH_LIMIT_EXCEEDED",
  "ORDER_CHAT_CLOSED",
  "ORDER_CHAT_ADMIN_READ_ONLY",
  "SHOP_ALREADY_INACTIVE",
  "SHOP_ALREADY_ACTIVE",
  "REVIEW_ALREADY_HIDDEN",
  "REVIEW_NOT_HIDDEN",
  "CHAT_ATTACHMENT_TOO_LARGE",
  "CHAT_ATTACHMENT_UNSUPPORTED_TYPE",
  "CHAT_ATTACHMENT_INVALID_STATE",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_ERROR: "Dữ liệu đầu vào không hợp lệ. Vui lòng kiểm tra lại.",
  INVALID_IMAGE: "Ảnh không hợp lệ. Chỉ hỗ trợ JPG, PNG, WEBP tối đa 5 MB và 1–5 ảnh.",
  UNAUTHORIZED: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  FORBIDDEN: "Bạn không có quyền truy cập hoặc thực hiện thao tác này.",
  ACCOUNT_BANNED: "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.",
  NOT_FOUND: "Không tìm thấy dữ liệu yêu cầu.",
  AUCTION_NOT_ACTIVE: "Phiên đấu giá chưa bắt đầu hoặc đã kết thúc.",
  BID_TOO_LOW: "Mức giá đặt thấp hơn mức tối thiểu yêu cầu.",
  ALREADY_LEADING: "Bạn đang là người dẫn đầu phiên đấu giá này.",
  SELF_BID_NOT_ALLOWED: "Bạn không thể tự đặt giá cho phiên đấu giá của chính mình.",
  AUCTION_NOT_EDITABLE: "Chỉ có thể chỉnh sửa phiên khi đang ở trạng thái Sắp diễn ra.",
  CANNOT_CANCEL: "Không thể hủy phiên đấu giá khi đã có lượt đặt giá.",
  PRODUCT_NOT_AVAILABLE: "Sản phẩm hiện không sẵn sàng để tạo phiên đấu giá.",
  PRODUCT_NOT_EDITABLE: "Chỉ có thể chỉnh sửa sản phẩm khi ở trạng thái Sẵn sàng.",
  INVALID_STATUS_TRANSITION: "Trạng thái hiện tại không cho phép thực hiện thao tác này.",
  CANNOT_BAN_ADMIN: "Không thể khóa tài khoản quản trị viên.",
  CANNOT_STRIKE_ADMIN: "Không thể ghi nhận cảnh báo cho tài khoản quản trị viên.",
  STRIKE_ALREADY_REVOKED: "Cảnh báo này đã được thu hồi trước đó.",
  CATEGORY_IN_USE: "Danh mục đang có sản phẩm sử dụng, không thể xóa.",
  ORDER_EXPIRED: "Đơn hàng đã quá hạn thanh toán.",
  ORDER_CANCELLED: "Đơn hàng đã bị hủy.",
  CONFLICT: "Dữ liệu vừa thay đổi, vui lòng thử lại.",
  PAYLOAD_TOO_LARGE: "Dung lượng tải lên vượt quá giới hạn cho phép (tối đa 25 MB).",
  TOO_MANY_REQUESTS: "Bạn đã đăng nhập sai quá nhiều lần, vui lòng thử lại sau 15 phút.",
  INTERNAL_ERROR: "Lỗi hệ thống. Vui lòng thử lại sau ít phút.",
  IMAGE_UPLOAD_FAILED: "Tải ảnh lên thất bại. Vui lòng thử lại.",
  NETWORK_ERROR: "Không kết nối được máy chủ. Kiểm tra mạng và thử lại.",
  EMAIL_NOT_VERIFIED: "Vui lòng xác minh email trước khi thực hiện thao tác này.",
  OAUTH_EMAIL_CONFLICT_UNVERIFIED:
    "Email này đã được đăng ký bằng mật khẩu nhưng chưa xác minh. Vui lòng đăng nhập bằng mật khẩu để xác minh email trước, hoặc đặt lại mật khẩu.",
  INVALID_OTP: "Mã xác minh không đúng hoặc đã hết hạn.",
  OTP_EXPIRED: "Mã xác minh đã hết hạn. Vui lòng yêu cầu gửi lại mã mới.",
  OTP_MAX_ATTEMPTS:
    "Bạn đã nhập sai mã quá số lần cho phép. Vui lòng yêu cầu gửi lại mã mới.",
  INVALID_GOOGLE_TOKEN: "Không thể xác thực tài khoản Google. Vui lòng thử lại.",
  EMAIL_ALREADY_VERIFIED: "Email tài khoản của bạn đã được xác minh.",
  PASSWORD_ALREADY_SET:
    "Tài khoản đã có mật khẩu. Vui lòng sử dụng chức năng Đổi mật khẩu.",
  INVALID_OR_EXPIRED_OTP: "Mã xác minh không đúng hoặc đã hết hạn.",
  SERVICE_UNAVAILABLE:
    "Dịch vụ tạm thời chưa sẵn sàng. Vui lòng thử lại sau hoặc đăng nhập bằng email và mật khẩu.",
  CUSTOM_CATEGORY_NAME_REQUIRED:
    "Vui lòng nhập tên loại sản phẩm cụ thể khi chọn danh mục Khác",
  INVALID_CUSTOM_CATEGORY_NAME:
    "Tên loại sản phẩm cụ thể phải từ 2 đến 100 ký tự",
  SYSTEM_CATEGORY_CANNOT_BE_DELETED: "Không thể xóa danh mục hệ thống Khác",
  SYSTEM_CATEGORY_SLUG_IMMUTABLE:
    "Không thể thay đổi slug của danh mục hệ thống Khác",
  CATEGORY_HAS_CHILDREN: "Không thể xóa danh mục đang có danh mục con",
  CATEGORY_MAX_DEPTH_EXCEEDED:
    "Chỉ hỗ trợ danh mục tối đa 2 cấp (danh mục cha và danh mục con)",
  CATEGORY_INVALID_PARENT: "Danh mục cha không hợp lệ",
  CATEGORY_NOT_LEAF: "Vui lòng chọn danh mục con cụ thể hoặc danh mục Khác",
  SYSTEM_CATEGORY_HIERARCHY_NOT_ALLOWED:
    "Không thể gắn danh mục cha hoặc danh mục con cho danh mục hệ thống Khác",
  SELF_WATCH_NOT_ALLOWED:
    "Bạn không thể tự theo dõi phiên đấu giá của chính mình.",
  SHOP_SLUG_ALREADY_EXISTS:
    "Đường dẫn (slug) cửa hàng này đã được sử dụng.",
  REVIEW_ORDER_NOT_COMPLETED:
    "Chỉ có thể đánh giá sau khi đơn hàng đã hoàn tất.",
  REVIEW_ALREADY_EXISTS: "Bạn đã gửi đánh giá cho đơn hàng này rồi.",
  REVIEW_EDIT_LIMIT_EXCEEDED:
    "Đánh giá chỉ được phép chỉnh sửa tối đa 1 lần.",
  REVIEW_EDIT_WINDOW_EXPIRED: "Đã quá thời hạn chỉnh sửa đánh giá.",
  REVIEW_HIDDEN_NOT_EDITABLE: "Không thể chỉnh sửa đánh giá đã bị ẩn.",
  AUCTION_NOT_WATCHABLE:
    "Chỉ có thể theo dõi phiên đấu giá đang diễn ra hoặc sắp diễn ra.",
  AUCTION_NOT_RELISTABLE:
    "Không thể đăng lại phiên đấu giá này ở trạng thái hiện tại.",
  SAVED_SEARCH_LIMIT_EXCEEDED:
    "Bạn đã đạt giới hạn tối đa số bộ lọc tìm kiếm đã lưu.",
  ORDER_CHAT_CLOSED: "Phòng chat đã đóng, không thể gửi tin nhắn mới.",
  ORDER_CHAT_ADMIN_READ_ONLY:
    "Quản trị viên chỉ có quyền xem lịch sử tin nhắn đơn hàng.",
  SHOP_ALREADY_INACTIVE: "Cửa hàng này đã bị tạm khóa trước đó.",
  SHOP_ALREADY_ACTIVE: "Cửa hàng này hiện đang hoạt động.",
  REVIEW_ALREADY_HIDDEN: "Đánh giá này đã bị ẩn trước đó.",
  REVIEW_NOT_HIDDEN: "Đánh giá này hiện không ở trạng thái ẩn.",
  CHAT_ATTACHMENT_TOO_LARGE: "Kích thước ảnh vượt quá giới hạn cho phép (10 MB).",
  CHAT_ATTACHMENT_UNSUPPORTED_TYPE:
    "Chỉ hỗ trợ tệp ảnh hợp lệ (JPG, PNG, WEBP, GIF).",
  CHAT_ATTACHMENT_INVALID_STATE:
    "Tệp ảnh đính kèm không tồn tại hoặc không hợp lệ cho cuộc trò chuyện này.",
};

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === "string" && (ERROR_CODES as readonly string[]).includes(value);
}

export function getErrorMessage(code?: string | null, backendMessage?: string): string {
  if (code && isErrorCode(code)) {
    if (
      (code === "VALIDATION_ERROR" ||
        code === "INVALID_STATUS_TRANSITION" ||
        code === "ACCOUNT_BANNED") &&
      backendMessage &&
      backendMessage.trim().length > 0
    ) {
      return backendMessage;
    }
    return ERROR_MESSAGES[code];
  }
  if (backendMessage && backendMessage.trim().length > 0) {
    return backendMessage;
  }
  return ERROR_MESSAGES.INTERNAL_ERROR;
}
