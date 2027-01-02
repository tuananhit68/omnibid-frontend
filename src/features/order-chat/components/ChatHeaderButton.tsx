"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { useDialogFocusTrap } from "@/components/ui/useDialogFocusTrap";
import { useSession } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { isRouteHiddenForChatDock, useChatDock } from "../ChatDockContext";
import { useChatConversations } from "../conversations-hooks";
import {
  useAdminSupportConversations,
  useAdminSupportInboxRealtime,
  useMySupportThreadSummary,
} from "../support-hooks";
import { AdminChatPopoverBody } from "./AdminChatPopoverBody";
import { UserChatPopoverBody } from "./UserChatPopoverBody";

export interface ChatHeaderButtonProps {
  className?: string;
}

export function ChatHeaderButton({ className }: ChatHeaderButtonProps) {
  const { user, isAuthenticated, isAdmin, ready } = useSession();
  const pathname = usePathname();
  const { openChat, openSupport } = useChatDock();
  const popoverId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const [openedPathname, setOpenedPathname] = useState<string | null>(null);
  const open = openedPathname === pathname;
  const closePopover = useCallback(() => setOpenedPathname(null), []);

  const canShow =
    ready &&
    isAuthenticated &&
    Boolean(user?.id) &&
    !isRouteHiddenForChatDock(pathname);

  const isUserSignedIn = canShow && !isAdmin;
  const isAdminSignedIn = canShow && isAdmin;

  // Đồng bộ badge tổng chưa đọc cho User (đơn hàng + hỗ trợ) và Admin (inbox hỗ trợ)
  const orderBadgeQuery = useChatConversations("all", {
    enabled: isUserSignedIn,
  });
  const mySupportQuery = useMySupportThreadSummary(isUserSignedIn);
  const adminBadgeQuery = useAdminSupportConversations(
    "all",
    "",
    isAdminSignedIn
  );

  useAdminSupportInboxRealtime(isAdminSignedIn);

  useDialogFocusTrap(open, popoverRef, closePopover, { lockScroll: false });

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        closePopover();
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open, closePopover]);

  if (!canShow || !user) return null;

  const userOrderUnread = orderBadgeQuery.data?.totalUnreadMessages ?? 0;
  const userSupportUnread = mySupportQuery.data?.unreadCount ?? 0;
  const userUnreadConvCount =
    (orderBadgeQuery.data?.totalUnreadConversations ?? 0) +
    (userSupportUnread > 0 ? 1 : 0);

  const adminUnreadConvCount =
    adminBadgeQuery.data?.totalUnreadConversations ?? 0;

  const badgeCount = isAdmin
    ? adminUnreadConvCount
    : userOrderUnread + userSupportUnread;
  const badgeLabel = badgeCount > 99 ? "99+" : String(badgeCount);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() =>
          setOpenedPathname((prev) => (prev === pathname ? null : pathname))
        }
        aria-label={
          isAdmin
            ? badgeCount > 0
              ? `Tin nhắn hỗ trợ (${badgeCount} hội thoại chưa đọc)`
              : "Tin nhắn hỗ trợ"
            : badgeCount > 0
              ? `Tin nhắn (${badgeCount} tin chưa đọc)`
              : "Tin nhắn"
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={popoverId}
        className={cn(
          "relative inline-flex size-11 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
          open
            ? "bg-primary-50 text-primary-600"
            : "text-text-secondary hover:bg-surface-subtle hover:text-text"
        )}
      >
        <MessageCircle className="size-5" aria-hidden="true" />
        {badgeCount > 0 && (
          <span
            key={badgeCount}
            aria-hidden="true"
            className="chat-badge-pop motion-reduce:animate-none absolute right-1 top-1 inline-flex min-w-4.5 h-4.5 items-center justify-center rounded-full bg-danger px-1 text-caption font-semibold leading-none text-text-inverse tabular"
          >
            {badgeLabel}
          </span>
        )}
      </button>

      {open && (
        <div
          ref={popoverRef}
          id={popoverId}
          role="dialog"
          aria-label={isAdmin ? "Tin nhắn hỗ trợ" : "Tin nhắn"}
          className="chat-popover-enter motion-reduce:animate-none origin-top-right fixed inset-x-3 top-16 z-50 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-90 rounded-xl border border-border-brand bg-surface shadow-md overflow-hidden"
        >
          {isAdmin ? (
            <AdminChatPopoverBody
              totalUnreadConversations={adminUnreadConvCount}
              onSelectUser={(uid, meta) => {
                openSupport(uid, meta);
                closePopover();
              }}
            />
          ) : (
            <UserChatPopoverBody
              currentUserId={user.id}
              totalUnreadConversations={userUnreadConvCount}
              supportThread={mySupportQuery.data}
              onSelectOrder={(oid, meta) => {
                openChat(oid, meta);
                closePopover();
              }}
              onSelectSupport={(uid, meta) => {
                openSupport(uid, meta);
                closePopover();
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
