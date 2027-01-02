"use client";

import {
  AlertTriangle,
  Ban,
  BookmarkCheck,
  CalendarClock,
  Clock,
  Headphones,
  MessageSquare,
  Star,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { NotificationType } from "@/types/enums";
import {
  AwardIcon,
  FlagIcon,
  ShoppingBagIcon,
  TrendingUpIcon,
  XCircleIcon,
} from "@/components/icons";

export interface NotificationTypeIconProps {
  type: NotificationType;
  size?: "sm" | "md";
  className?: string;
}

const TYPE_STYLE: Record<NotificationType, string> = {
  [NotificationType.OUTBID]: "bg-tertiary-50 text-tertiary-600",
  [NotificationType.AUCTION_RESULT]: "bg-info-bg text-info",
  [NotificationType.AUCTION_CANCELLED]: "bg-danger-bg text-danger",
  [NotificationType.AUCTION_ENDING_SOON]: "bg-warning-bg text-warning-strong",
  [NotificationType.ORDER_UPDATE]: "bg-primary-50 text-primary-600",
  [NotificationType.REPORT_RESOLVED]: "bg-neutral-bg text-neutral",
  [NotificationType.ACCOUNT_WARNING]: "bg-warning-bg text-warning-strong",
  [NotificationType.ACCOUNT_BANNED]: "bg-danger-bg text-danger",
  [NotificationType.WATCHLIST_STARTING_SOON]: "bg-info-bg text-info",
  [NotificationType.NEW_REVIEW]: "bg-success-bg text-success-strong",
  [NotificationType.SAVED_SEARCH_MATCH]: "bg-primary-50 text-primary-600",
  [NotificationType.ORDER_CHAT_MESSAGE]: "bg-info-bg text-info",
  [NotificationType.SUPPORT_CHAT_MESSAGE]: "bg-primary-50 text-primary-600",
};

export function NotificationTypeIcon({
  type,
  size = "md",
  className,
}: NotificationTypeIconProps) {
  const iconClass = size === "sm" ? "size-4" : "size-5";

  const renderIcon = () => {
    switch (type) {
      case NotificationType.OUTBID:
        return <TrendingUpIcon className={iconClass} />;
      case NotificationType.AUCTION_RESULT:
        return <AwardIcon className={iconClass} />;
      case NotificationType.AUCTION_CANCELLED:
        return <XCircleIcon className={iconClass} />;
      case NotificationType.AUCTION_ENDING_SOON:
        return <Clock className={iconClass} aria-hidden="true" />;
      case NotificationType.ORDER_UPDATE:
        return <ShoppingBagIcon className={iconClass} />;
      case NotificationType.REPORT_RESOLVED:
        return <FlagIcon className={iconClass} />;
      case NotificationType.ACCOUNT_WARNING:
        return <AlertTriangle className={iconClass} aria-hidden="true" />;
      case NotificationType.ACCOUNT_BANNED:
        return <Ban className={iconClass} aria-hidden="true" />;
      case NotificationType.WATCHLIST_STARTING_SOON:
        return <CalendarClock className={iconClass} aria-hidden="true" />;
      case NotificationType.NEW_REVIEW:
        return <Star className={iconClass} aria-hidden="true" />;
      case NotificationType.SAVED_SEARCH_MATCH:
        return <BookmarkCheck className={iconClass} aria-hidden="true" />;
      case NotificationType.ORDER_CHAT_MESSAGE:
        return <MessageSquare className={iconClass} aria-hidden="true" />;
      case NotificationType.SUPPORT_CHAT_MESSAGE:
        return <Headphones className={iconClass} aria-hidden="true" />;
    }
  };

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg",
        size === "sm" ? "size-8" : "size-10",
        TYPE_STYLE[type],
        className
      )}
      aria-hidden="true"
    >
      {renderIcon()}
    </span>
  );
}
