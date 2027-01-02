import type { Notification } from "@/lib/api/contract";
import { NOTIFICATION_TYPE_META, NotificationType } from "@/types/enums";

export const NOTIFICATION_TYPE_OPTIONS: Array<{
  value: "" | NotificationType;
  label: string;
}> = [
  { value: "", label: "Tất cả loại thông báo" },
  {
    value: NotificationType.OUTBID,
    label: NOTIFICATION_TYPE_META[NotificationType.OUTBID].label,
  },
  {
    value: NotificationType.AUCTION_RESULT,
    label: NOTIFICATION_TYPE_META[NotificationType.AUCTION_RESULT].label,
  },
  {
    value: NotificationType.AUCTION_CANCELLED,
    label: NOTIFICATION_TYPE_META[NotificationType.AUCTION_CANCELLED].label,
  },
  {
    value: NotificationType.AUCTION_ENDING_SOON,
    label: NOTIFICATION_TYPE_META[NotificationType.AUCTION_ENDING_SOON].label,
  },
  {
    value: NotificationType.WATCHLIST_STARTING_SOON,
    label: NOTIFICATION_TYPE_META[NotificationType.WATCHLIST_STARTING_SOON].label,
  },
  {
    value: NotificationType.ORDER_UPDATE,
    label: NOTIFICATION_TYPE_META[NotificationType.ORDER_UPDATE].label,
  },
  {
    value: NotificationType.ORDER_CHAT_MESSAGE,
    label: NOTIFICATION_TYPE_META[NotificationType.ORDER_CHAT_MESSAGE].label,
  },
  {
    value: NotificationType.SUPPORT_CHAT_MESSAGE,
    label: NOTIFICATION_TYPE_META[NotificationType.SUPPORT_CHAT_MESSAGE].label,
  },
  {
    value: NotificationType.NEW_REVIEW,
    label: NOTIFICATION_TYPE_META[NotificationType.NEW_REVIEW].label,
  },
  {
    value: NotificationType.SAVED_SEARCH_MATCH,
    label: NOTIFICATION_TYPE_META[NotificationType.SAVED_SEARCH_MATCH].label,
  },
  {
    value: NotificationType.REPORT_RESOLVED,
    label: NOTIFICATION_TYPE_META[NotificationType.REPORT_RESOLVED].label,
  },
  {
    value: NotificationType.ACCOUNT_WARNING,
    label: NOTIFICATION_TYPE_META[NotificationType.ACCOUNT_WARNING].label,
  },
  {
    value: NotificationType.ACCOUNT_BANNED,
    label: NOTIFICATION_TYPE_META[NotificationType.ACCOUNT_BANNED].label,
  },
];

export const VALID_NOTIFICATION_TYPES = new Set<string>(
  Object.values(NotificationType)
);

export function getNotificationTargetHref(
  notification: Notification
): string | null {
  if (
    notification.type === NotificationType.ACCOUNT_WARNING ||
    notification.type === NotificationType.ACCOUNT_BANNED ||
    notification.refType === "USER" ||
    notification.refType === "STRIKE"
  ) {
    return "/me/profile";
  }

  if (notification.type === NotificationType.ORDER_CHAT_MESSAGE) {
    if (notification.refId) {
      return `/orders/${notification.refId}`;
    }
    return "/me/orders";
  }

  if (notification.type === NotificationType.SUPPORT_CHAT_MESSAGE) {
    return "/me/notifications";
  }

  if (notification.type === NotificationType.NEW_REVIEW) {
    if (notification.refType === "ORDER" && notification.refId) {
      return `/orders/${notification.refId}`;
    }
    return "/me/orders";
  }

  if (notification.type === NotificationType.SAVED_SEARCH_MATCH) {
    if (notification.refType === "AUCTION" && notification.refId) {
      return `/auctions/${notification.refId}`;
    }
    return "/auctions";
  }

  if (!notification.refId) return null;
  if (notification.refType === "AUCTION") {
    return `/auctions/${notification.refId}`;
  }
  if (notification.refType === "ORDER") {
    return `/orders/${notification.refId}`;
  }
  return null;
}
