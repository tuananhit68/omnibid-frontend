"use client";

import { Suspense, useCallback, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Store } from "lucide-react";
import { cn } from "@/lib/cn";
import { useUnreadNotificationCount } from "@/features/notification/hooks";
import { SkipLink } from "./SkipLink";
import { PublicFooter, PublicHeader } from "./PublicLayout";
import { Breadcrumb } from "../ui/Breadcrumb";
import { useDialogFocusTrap } from "../ui/useDialogFocusTrap";
import {
  BellIcon,
  BoxIcon,
  CloseIcon,
  GavelIcon,
  HistoryIcon,
  MenuIcon,
  ShoppingBagIcon,
  UserIcon,
} from "../icons";

export interface AccountLayoutProps {
  children: ReactNode;
  unreadNotifications?: number;
}

const ACCOUNT_NAV = [
  { href: "/me/profile", label: "Hồ sơ", icon: UserIcon },
  { href: "/me/shop", label: "Cửa hàng của tôi", icon: Store },
  { href: "/me/products", label: "Sản phẩm của tôi", icon: BoxIcon },
  { href: "/me/auctions", label: "Phiên của tôi", icon: GavelIcon },
  { href: "/me/bids", label: "Lượt đặt giá", icon: HistoryIcon },
  { href: "/me/watchlist", label: "Theo dõi", icon: Heart },
  { href: "/me/orders", label: "Đơn hàng", icon: ShoppingBagIcon },
  { href: "/me/notifications", label: "Thông báo", icon: BellIcon },
] as const;

function resolveAccountBreadcrumbs(pathname: string) {
  const base = [
    { label: "Trang chủ", href: "/" },
    { label: "Tài khoản", href: "/me/profile" },
  ];
  if (pathname.startsWith("/orders/")) {
    return [
      ...base,
      { label: "Đơn hàng", href: "/me/orders" },
      { label: "Chi tiết đơn hàng" },
    ];
  }
  if (pathname === "/me/products/new") {
    return [
      ...base,
      { label: "Sản phẩm của tôi", href: "/me/products" },
      { label: "Thêm sản phẩm" },
    ];
  }
  if (/^\/me\/products\/\d+\/edit$/.test(pathname)) {
    return [
      ...base,
      { label: "Sản phẩm của tôi", href: "/me/products" },
      { label: "Chỉnh sửa sản phẩm" },
    ];
  }
  if (pathname === "/me/auctions/new") {
    return [
      ...base,
      { label: "Phiên của tôi", href: "/me/auctions" },
      { label: "Tạo phiên đấu giá" },
    ];
  }
  if (/^\/me\/auctions\/\d+$/.test(pathname)) {
    return [
      ...base,
      { label: "Phiên của tôi", href: "/me/auctions" },
      { label: "Quản lý phiên" },
    ];
  }
  const found = ACCOUNT_NAV.find((item) => pathname.startsWith(item.href));
  return [...base, { label: found?.label ?? "Tài khoản" }];
}

function AccountLayoutInner({
  children,
  unreadNotifications,
}: AccountLayoutProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const { unreadCount: fetchedUnread } = useUnreadNotificationCount();
  const unreadCount = unreadNotifications ?? fetchedUnread;

  useDialogFocusTrap(drawerOpen, drawerRef, closeDrawer);

  const breadcrumbItems = resolveAccountBreadcrumbs(pathname);

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Menu tài khoản" className="space-y-1">
      {ACCOUNT_NAV.map((item) => {
        const Icon = item.icon;
        const active =
          pathname.startsWith(item.href) ||
          (item.href === "/me/orders" && pathname.startsWith("/orders/"));
        const showBadge =
          item.href === "/me/notifications" && unreadCount > 0;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
            className={cn(
              "flex h-11 items-center justify-between rounded-md px-3 text-small font-medium transition-colors",
              active
                ? "bg-primary-50 text-primary-600"
                : "text-text-secondary hover:bg-surface-subtle hover:text-text"
            )}
          >
            <span className="inline-flex items-center gap-2.5">
              <Icon className="size-4.5 shrink-0" />
              <span>{item.label}</span>
            </span>
            {showBadge && (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-danger px-1.5 py-0.5 text-caption font-semibold text-text-inverse tabular">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <SkipLink />
      <PublicHeader />

      <div className="mx-auto w-full max-w-page flex-1 px-4 py-6 md:px-6 lg:px-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <Breadcrumb items={breadcrumbItems} className="min-w-0" />
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Mở danh mục tài khoản"
            className="inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-md border border-border-brand bg-surface px-3 text-small font-medium text-text lg:hidden hover:bg-surface-subtle"
          >
            <MenuIcon className="size-4 shrink-0" />
            <span>Tài khoản</span>
          </button>
        </div>

        <div className="flex items-start gap-6">
          {/* Sidebar 256px trên desktop */}
          <aside className="hidden lg:block w-64 shrink-0 rounded-xl border border-border-brand bg-surface p-4">
            <p className="mb-3 px-3 text-h4 text-text">Tài khoản</p>
            {renderNavLinks()}
          </aside>

          {/* Drawer mobile */}
          {drawerOpen && (
            <div
              className="fixed inset-0 z-40 flex lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Danh mục tài khoản"
            >
              <div
                className="fixed inset-0 bg-overlay"
                onClick={closeDrawer}
              />
              <div
                ref={drawerRef}
                className="relative z-10 flex w-72 max-w-full flex-col bg-surface p-4 shadow-lg"
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-h3 text-text">Tài khoản</span>
                  <button
                    type="button"
                    aria-label="Đóng danh mục tài khoản"
                    onClick={closeDrawer}
                    className="inline-flex size-11 items-center justify-center rounded-md text-text-secondary hover:bg-surface-subtle"
                  >
                    <CloseIcon className="size-5" />
                  </button>
                </div>
                {renderNavLinks(closeDrawer)}
              </div>
            </div>
          )}

          {/* Nội dung chính tối đa 960px */}
          <main id="main-content" className="min-w-0 flex-1 max-w-240">
            {children}
          </main>
        </div>
      </div>

      <PublicFooter />
    </div>
  );
}

export function AccountLayout(props: AccountLayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg">
          <div className="h-16 border-b border-border-brand bg-surface" />
        </div>
      }
    >
      <AccountLayoutInner {...props} />
    </Suspense>
  );
}
