"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import { refreshSession } from "@/lib/api/client";
import { clearSession, useSession } from "@/lib/auth/session";
import { resetWsClient } from "@/lib/ws";
import { useNotificationRealtime } from "@/features/notification/hooks";
import { UnreadTabTitleSync } from "@/features/notification/components";
import { ChatDock, ChatDockProvider } from "@/features/order-chat";

const REFRESH_BEFORE_EXPIRY_MS = 60_000;

function AuthAndRealtimeBridge() {
  const { isAuthenticated, expiresAt, ready } = useSession();

  // Chủ động làm mới accessToken ngắn hạn (15 phút) trước khi hết hạn ~60 giây
  useEffect(() => {
    if (!ready || !isAuthenticated || !expiresAt) return;

    const expiryMs = Date.parse(expiresAt);
    if (Number.isNaN(expiryMs)) return;

    let cancelled = false;
    const delayMs = Math.max(0, expiryMs - Date.now() - REFRESH_BEFORE_EXPIRY_MS);
    const timer = window.setTimeout(async () => {
      const refreshed = await refreshSession();
      if (cancelled) return;
      if (!refreshed) {
        clearSession();
        resetWsClient();
        if (
          typeof window !== "undefined" &&
          !window.location.pathname.startsWith("/login")
        ) {
          const isProtected =
            window.location.pathname.startsWith("/me") ||
            window.location.pathname.startsWith("/orders") ||
            window.location.pathname.startsWith("/admin");
          if (isProtected) {
            window.location.href = "/login?reason=expired";
          }
        }
      }
    }, Math.min(delayMs, 2_147_483_647));

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [ready, isAuthenticated, expiresAt]);

  // Đăng ký /user/queue/notifications realtime cho USER đã đăng nhập
  useNotificationRealtime();

  return (
    <Suspense fallback={null}>
      <UnreadTabTitleSync />
      <ChatDock />
    </Suspense>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <ChatDockProvider>
          <AuthAndRealtimeBridge />
          {children}
        </ChatDockProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
