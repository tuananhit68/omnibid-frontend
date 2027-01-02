"use client";

import { useEffect, useRef } from "react";
import { Ban, Copy, Eye, MessageCircle, ShieldCheck } from "lucide-react";
import type { AdminUser } from "@/lib/api/contract";
import { UserRole, UserStatus } from "@/types/enums";

export interface AdminUserContextMenuState {
  user: AdminUser;
  x: number;
  y: number;
}

export interface AdminUserContextMenuProps {
  menu: AdminUserContextMenuState | null;
  currentAdminId?: number | null;
  onClose: () => void;
  onMessage: (user: AdminUser) => void;
  onViewDetail: (user: AdminUser) => void;
  onBan: (user: AdminUser) => void;
  onUnban: (user: AdminUser) => void;
  onCopyEmail: (user: AdminUser) => void;
}

const MENU_EST_WIDTH = 224;
const MENU_EST_HEIGHT = 216;
const VIEWPORT_PADDING = 12;

export function AdminUserContextMenu({
  menu,
  currentAdminId,
  onClose,
  onMessage,
  onViewDetail,
  onBan,
  onUnban,
  onCopyEmail,
}: AdminUserContextMenuProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menu) return;

    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const handleViewportChange = () => onClose();

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [menu, onClose]);

  if (!menu) return null;

  const { user } = menu;
  const isSelf = currentAdminId === user.id;
  const canModerate = user.role !== UserRole.ADMIN && !isSelf;

  const maxLeft =
    typeof window !== "undefined"
      ? Math.max(VIEWPORT_PADDING, window.innerWidth - MENU_EST_WIDTH - VIEWPORT_PADDING)
      : menu.x;
  const maxTop =
    typeof window !== "undefined"
      ? Math.max(VIEWPORT_PADDING, window.innerHeight - MENU_EST_HEIGHT - VIEWPORT_PADDING)
      : menu.y;

  const left = Math.min(Math.max(VIEWPORT_PADDING, menu.x), maxLeft);
  const top = Math.min(Math.max(VIEWPORT_PADDING, menu.y), maxTop);

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={`Thao tác với ${user.fullName}`}
      style={{ left, top }}
      className="admin-context-menu-enter motion-reduce:animate-none fixed z-50 w-56 overflow-hidden rounded-xl border border-border-brand bg-surface p-1.5 shadow-lg"
    >
      <div className="border-b border-border-subtle px-2.5 py-1.5 mb-1">
        <p className="truncate text-caption font-semibold text-text">
          {user.fullName}
        </p>
        <p className="truncate text-caption text-text-tertiary">{user.email}</p>
      </div>

      {!isSelf && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onMessage(user);
            onClose();
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-small font-medium text-primary-700 transition-colors hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-focus"
        >
          <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
          <span>Nhắn tin</span>
        </button>
      )}

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onViewDetail(user);
          onClose();
        }}
        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-small text-text transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-focus"
      >
        <Eye className="size-4 shrink-0 text-text-secondary" aria-hidden="true" />
        <span>Xem chi tiết</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onCopyEmail(user);
          onClose();
        }}
        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-small text-text transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-focus"
      >
        <Copy className="size-4 shrink-0 text-text-secondary" aria-hidden="true" />
        <span>Sao chép email</span>
      </button>

      {canModerate && (
        <>
          <div className="my-1 border-t border-border-subtle" />
          {user.status === UserStatus.ACTIVE ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onBan(user);
                onClose();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-small font-medium text-danger transition-colors hover:bg-danger-bg focus-visible:outline-2 focus-visible:outline-focus"
            >
              <Ban className="size-4 shrink-0" aria-hidden="true" />
              <span>Khóa tài khoản</span>
            </button>
          ) : (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onUnban(user);
                onClose();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-small font-medium text-success-strong transition-colors hover:bg-success-bg focus-visible:outline-2 focus-visible:outline-focus"
            >
              <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
              <span>Mở khóa tài khoản</span>
            </button>
          )}
        </>
      )}
    </div>
  );
}
