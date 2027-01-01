"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSession } from "@/lib/auth/session";
import {
  chatDockReducer,
  clearPersistedDockState,
  INITIAL_CHAT_DOCK_STATE,
  loadPersistedDockState,
  savePersistedDockState,
} from "./dock-state";

export type DockViewport = "desktop" | "tablet" | "mobile";

export interface ChatDockContextValue {
  expandedIds: number[];
  minimizedIds: number[];
  viewport: DockViewport;
  maxExpanded: number;
  openChat: (orderId: number) => void;
  focusChat: (orderId: number) => void;
  minimizeChat: (orderId: number) => void;
  closeChat: (orderId: number) => void;
  resetDock: () => void;
}

const ChatDockContext = createContext<ChatDockContextValue | null>(null);

function resolveViewport(width: number): DockViewport {
  if (width >= 1024) return "desktop";
  if (width >= 768) return "tablet";
  return "mobile";
}

export function isRouteHiddenForChatDock(pathname: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname.startsWith("/admin")
  );
}

export function extractOrderDetailId(pathname: string | null): number | null {
  if (!pathname) return null;
  const match = pathname.match(/^\/orders\/(\d+)(?:\/|$)/);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function ChatDockProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isAdmin, ready } = useSession();
  const [state, dispatch] = useReducer(chatDockReducer, INITIAL_CHAT_DOCK_STATE);
  const [viewport, setViewport] = useState<DockViewport>("desktop");
  const hydratedUserIdRef = useRef<number | null>(null);

  const isUser = ready && isAuthenticated && !isAdmin && Boolean(user?.id);
  const userId = isUser && user ? user.id : null;
  const maxExpanded = viewport === "desktop" ? 2 : 1;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncViewport = () => setViewport(resolveViewport(window.innerWidth));
    syncViewport();
    window.addEventListener("resize", syncViewport);
    return () => window.removeEventListener("resize", syncViewport);
  }, []);

  useEffect(() => {
    dispatch({ type: "enforce_limit", maxExpanded });
  }, [maxExpanded]);

  useEffect(() => {
    if (!ready) return;

    if (userId === null) {
      if (hydratedUserIdRef.current !== null) {
        hydratedUserIdRef.current = null;
        clearPersistedDockState();
        dispatch({ type: "reset" });
      }
      return;
    }

    if (hydratedUserIdRef.current !== userId) {
      hydratedUserIdRef.current = userId;
      const restored = loadPersistedDockState(userId);
      dispatch({ type: "hydrate", state: restored });
    }
  }, [ready, userId]);

  useEffect(() => {
    if (userId === null || hydratedUserIdRef.current !== userId) return;
    savePersistedDockState(userId, state);
  }, [userId, state]);

  const openChat = useCallback(
    (orderId: number) => {
      if (!Number.isInteger(orderId) || orderId <= 0) return;
      dispatch({ type: "open", orderId, maxExpanded });
    },
    [maxExpanded]
  );

  const minimizeChat = useCallback((orderId: number) => {
    dispatch({ type: "minimize", orderId });
  }, []);

  const closeChat = useCallback((orderId: number) => {
    dispatch({ type: "close", orderId });
  }, []);

  const resetDock = useCallback(() => {
    clearPersistedDockState();
    dispatch({ type: "reset" });
  }, []);

  const value = useMemo<ChatDockContextValue>(
    () => ({
      expandedIds: isUser ? state.expandedIds : [],
      minimizedIds: isUser ? state.minimizedIds : [],
      viewport,
      maxExpanded,
      openChat,
      focusChat: openChat,
      minimizeChat,
      closeChat,
      resetDock,
    }),
    [
      isUser,
      state.expandedIds,
      state.minimizedIds,
      viewport,
      maxExpanded,
      openChat,
      minimizeChat,
      closeChat,
      resetDock,
    ]
  );

  return (
    <ChatDockContext.Provider value={value}>
      {children}
    </ChatDockContext.Provider>
  );
}

export function useChatDock(): ChatDockContextValue {
  const ctx = useContext(ChatDockContext);
  if (!ctx) {
    throw new Error("useChatDock must be used within ChatDockProvider");
  }
  return ctx;
}

export function useOptionalChatDock(): ChatDockContextValue | null {
  return useContext(ChatDockContext);
}
