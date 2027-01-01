"use client";

import { useEffect } from "react";
import { useSession } from "@/lib/auth/session";
import { useUnreadNotificationCount } from "../hooks";

const UNREAD_PREFIX_REGEX = /^\(\d+\+?\)\s+/;

export function formatTabTitleWithUnread(
  currentTitle: string,
  unreadCount: number
): string {
  const baseTitle = currentTitle.replace(UNREAD_PREFIX_REGEX, "");
  if (unreadCount <= 0) {
    return baseTitle;
  }
  const badge = unreadCount > 99 ? "99+" : String(unreadCount);
  return `(${badge}) ${baseTitle}`;
}

/**
 * Đồng bộ số thông báo chưa đọc lên tiêu đề tab trình duyệt:
 * - 0 / đăng xuất / admin: giữ tiêu đề gốc
 * - 1..99: (n) <tiêu đề>
 * - > 99: (99+) <tiêu đề>
 * Dùng MutationObserver trên <title> / <head> để giữ tiền tố khi đổi route Next.js App Router.
 */
export function UnreadTabTitleSync() {
  const { isAuthenticated, isAdmin, ready } = useSession();
  const { unreadCount } = useUnreadNotificationCount();

  const activeCount = ready && isAuthenticated && !isAdmin ? unreadCount : 0;

  useEffect(() => {
    if (typeof document === "undefined") return;

    const applyTitle = () => {
      const expected = formatTabTitleWithUnread(document.title, activeCount);
      if (document.title !== expected) {
        document.title = expected;
      }
    };

    applyTitle();

    let titleObserver: MutationObserver | null = null;
    const attachTitleObserver = () => {
      titleObserver?.disconnect();
      const titleEl = document.querySelector("title");
      if (!titleEl) return;
      titleObserver = new MutationObserver(() => {
        applyTitle();
      });
      titleObserver.observe(titleEl, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    };

    attachTitleObserver();

    const headObserver = new MutationObserver(() => {
      attachTitleObserver();
      applyTitle();
    });
    if (document.head) {
      headObserver.observe(document.head, { childList: true });
    }

    return () => {
      titleObserver?.disconnect();
      headObserver.disconnect();
      const cleanTitle = document.title.replace(UNREAD_PREFIX_REGEX, "");
      if (document.title !== cleanTitle) {
        document.title = cleanTitle;
      }
    };
  }, [activeCount]);

  return null;
}
