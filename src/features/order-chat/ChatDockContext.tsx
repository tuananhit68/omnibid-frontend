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
  makeOrderChatKey,
  makeSupportChatKey,
  savePersistedDockState,
  type ChatThreadKey,
} from "./dock-state";

export type DockViewport = "desktop" | "tablet" | "mobile";

export interface ChatThreadMeta {
  title?: string | null;
  avatarUrl?: string | null;
}

export interface ChatDockContextValue {
  expandedKeys: ChatThreadKey[];
  minimizedKeys: ChatThreadKey[];
  threadMeta: Record<string, ChatThreadMeta>;
  viewport: DockViewport;
  maxExpanded: number;
  maxVisibleMinimized: number;
  setThreadMeta: (key: ChatThreadKey, meta: ChatThreadMeta) => void;
  openThread: (key: ChatThreadKey, meta?: ChatThreadMeta) => void;
  focusThread: (key: ChatThreadKey) => void;
  minimizeThread: (key: ChatThreadKey) => void;
  closeThread: (key: ChatThreadKey) => void;
  clearMinimizedThreads: () => void;
  openChat: (orderId: number, meta?: ChatThreadMeta) => void;
  openSupport: (userId: number, meta?: ChatThreadMeta) => void;
  resetDock: () => void;
}

const ChatDockContext = createContext<ChatDockContextValue | null>(null);

function resolveViewport(width: number): DockViewport {
  if (width >= 1024) return "desktop";
  if (width >= 768) return "tablet";
  return "mobile";
}

function resolveMaxVisibleMinimized(width: number, height: number): number {
  return width >= 768 && height >= 720 ? 4 : 2;
}

export function isRouteHiddenForChatDock(pathname: string | null): boolean {
  if (!pathname) return false;
  return pathname === "/login" || pathname === "/register";
}

export function ChatDockProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, ready } = useSession();
  const [state, dispatch] = useReducer(chatDockReducer, INITIAL_CHAT_DOCK_STATE);
  const [threadMeta, setThreadMetaMap] = useState<Record<string, ChatThreadMeta>>({});
  const [viewport, setViewport] = useState<DockViewport>("desktop");
  const [maxVisibleMinimized, setMaxVisibleMinimized] = useState<number>(4);
  const hydratedUserIdRef = useRef<number | null>(null);

  const isSignedIn = ready && isAuthenticated && Boolean(user?.id);
  const userId = isSignedIn && user ? user.id : null;
  const maxExpanded = viewport === "desktop" ? 2 : 1;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncViewport = () => {
      setViewport(resolveViewport(window.innerWidth));
      setMaxVisibleMinimized(
        resolveMaxVisibleMinimized(window.innerWidth, window.innerHeight)
      );
    };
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
        const prevUserId = hydratedUserIdRef.current;
        hydratedUserIdRef.current = null;
        clearPersistedDockState(prevUserId);
        setThreadMetaMap({});
        dispatch({ type: "reset" });
      }
      return;
    }

    if (hydratedUserIdRef.current !== userId) {
      hydratedUserIdRef.current = userId;
      const restored = loadPersistedDockState(userId);
      setThreadMetaMap({});
      dispatch({ type: "hydrate", state: restored });
    }
  }, [ready, userId]);

  useEffect(() => {
    if (userId === null || hydratedUserIdRef.current !== userId) return;
    savePersistedDockState(userId, state);
  }, [userId, state]);

  const setThreadMeta = useCallback(
    (key: ChatThreadKey, meta: ChatThreadMeta) => {
      setThreadMetaMap((prev) => {
        const existing = prev[key];
        const nextTitle = meta.title ?? existing?.title ?? null;
        const nextAvatar =
          meta.avatarUrl !== undefined
            ? meta.avatarUrl
            : (existing?.avatarUrl ?? null);
        if (
          existing &&
          existing.title === nextTitle &&
          existing.avatarUrl === nextAvatar
        ) {
          return prev;
        }
        return {
          ...prev,
          [key]: { title: nextTitle, avatarUrl: nextAvatar },
        };
      });
    },
    []
  );

  const openThread = useCallback(
    (key: ChatThreadKey, meta?: ChatThreadMeta) => {
      if (meta) setThreadMeta(key, meta);
      dispatch({ type: "open", key, maxExpanded });
    },
    [maxExpanded, setThreadMeta]
  );

  const focusThread = useCallback(
    (key: ChatThreadKey) => {
      dispatch({ type: "open", key, maxExpanded });
    },
    [maxExpanded]
  );

  const minimizeThread = useCallback((key: ChatThreadKey) => {
    dispatch({ type: "minimize", key });
  }, []);

  const closeThread = useCallback((key: ChatThreadKey) => {
    dispatch({ type: "close", key });
  }, []);

  const clearMinimizedThreads = useCallback(() => {
    dispatch({ type: "clear_minimized" });
  }, []);

  const openChat = useCallback(
    (orderId: number, meta?: ChatThreadMeta) => {
      if (!Number.isInteger(orderId) || orderId <= 0) return;
      openThread(makeOrderChatKey(orderId), meta);
    },
    [openThread]
  );

  const openSupport = useCallback(
    (targetUserId: number, meta?: ChatThreadMeta) => {
      if (!Number.isInteger(targetUserId) || targetUserId <= 0) return;
      openThread(makeSupportChatKey(targetUserId), meta);
    },
    [openThread]
  );

  const resetDock = useCallback(() => {
    clearPersistedDockState();
    setThreadMetaMap({});
    dispatch({ type: "reset" });
  }, []);

  const value = useMemo<ChatDockContextValue>(
    () => ({
      expandedKeys: isSignedIn ? state.expandedKeys : [],
      minimizedKeys: isSignedIn ? state.minimizedKeys : [],
      threadMeta: isSignedIn ? threadMeta : {},
      viewport,
      maxExpanded,
      maxVisibleMinimized,
      setThreadMeta,
      openThread,
      focusThread,
      minimizeThread,
      closeThread,
      clearMinimizedThreads,
      openChat,
      openSupport,
      resetDock,
    }),
    [
      isSignedIn,
      state.expandedKeys,
      state.minimizedKeys,
      threadMeta,
      viewport,
      maxExpanded,
      maxVisibleMinimized,
      setThreadMeta,
      openThread,
      focusThread,
      minimizeThread,
      closeThread,
      clearMinimizedThreads,
      openChat,
      openSupport,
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
