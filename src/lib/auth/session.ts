"use client";

import { useEffect, useState, useCallback } from "react";
import type { LoginResponse, UserSummary } from "@/lib/api/contract";
import { UserRole } from "@/types/enums";

export const SESSION_KEY = "omnibid_session_v4";
const COOKIE_AUTH = "omnibid_auth";
const COOKIE_ROLE = "omnibid_role";
export const SESSION_EVENT = "omnibid:session-change";
// Cờ cookie cho proxy.ts sống lâu hơn accessToken ngắn hạn (15 phút) để client kịp refresh bằng HttpOnly cookie
const FLAG_COOKIE_MAX_AGE_SEC = 7 * 24 * 60 * 60;

export interface StoredSession {
  accessToken: string;
  expiresAt: string;
  user: UserSummary;
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function setFlagCookie(name: string, value: string) {
  if (!isBrowser()) return;
  document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${FLAG_COOKIE_MAX_AGE_SEC}; path=/; SameSite=Lax`;
}

function clearCookie(name: string) {
  if (!isBrowser()) return;
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
}

export function notifySessionChange() {
  if (!isBrowser()) return;
  window.dispatchEvent(new Event(SESSION_EVENT));
}

let storageSyncInitialized = false;

export function initSessionStorageSync(): void {
  if (!isBrowser() || storageSyncInitialized) return;
  storageSyncInitialized = true;
  window.addEventListener("storage", (event: StorageEvent) => {
    if (event.key === null || event.key === SESSION_KEY) {
      notifySessionChange();
    }
  });
}

initSessionStorageSync();

export function subscribeSessionChange(
  listener: (session: StoredSession | null) => void
): () => void {
  if (!isBrowser()) return () => {};
  initSessionStorageSync();
  const handleChange = () => {
    listener(getStoredSession());
  };
  window.addEventListener(SESSION_EVENT, handleChange);
  return () => {
    window.removeEventListener(SESSION_EVENT, handleChange);
  };
}

export function isSessionExpired(expiresAt: string, bufferMs = 0): boolean {
  const ms = Date.parse(expiresAt);
  if (Number.isNaN(ms)) return false;
  return Date.now() + bufferMs >= ms;
}

export function getStoredSession(): StoredSession | null {
  if (!isBrowser()) return null;
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed?.accessToken || !parsed?.user) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getAccessToken(): string | null {
  const session = getStoredSession();
  if (!session) return null;
  if (isSessionExpired(session.expiresAt)) {
    return null;
  }
  return session.accessToken;
}

export function saveSession(login: LoginResponse): void {
  if (!isBrowser()) return;
  const session: StoredSession = {
    accessToken: login.accessToken,
    expiresAt: login.expiresAt,
    user: login.user,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  // Cookie chỉ chứa cờ phân quyền cho proxy.ts, tuyệt đối không lưu JWT
  setFlagCookie(COOKIE_AUTH, "1");
  setFlagCookie(COOKIE_ROLE, login.user.role);
  notifySessionChange();
}

export function updateSessionUser(patch: Partial<UserSummary>): void {
  if (!isBrowser()) return;
  const current = getStoredSession();
  if (!current) return;
  const updated: StoredSession = {
    ...current,
    user: { ...current.user, ...patch },
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
  setFlagCookie(COOKIE_ROLE, updated.user.role);
  notifySessionChange();
}

export function clearSession(): void {
  if (!isBrowser()) return;
  localStorage.removeItem(SESSION_KEY);
  // Dọn khóa cũ nếu còn tồn tại từ phiên bản trước
  localStorage.removeItem("omnibid_token");
  localStorage.removeItem("omnibid_user");
  sessionStorage.removeItem("omnibid_token");
  sessionStorage.removeItem("omnibid_user");
  clearCookie("omnibid_token");
  clearCookie(COOKIE_AUTH);
  clearCookie(COOKIE_ROLE);
  notifySessionChange();
}

export interface SessionState {
  user: UserSummary | null;
  token: string | null;
  expiresAt: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  ready: boolean;
}

export function useSession(): SessionState {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [ready, setReady] = useState(false);

  const syncFromStorage = useCallback(() => {
    const current = getStoredSession();
    setSession(current);
    setReady(true);
  }, []);

  useEffect(() => {
    initSessionStorageSync();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    syncFromStorage();

    window.addEventListener(SESSION_EVENT, syncFromStorage);
    return () => {
      window.removeEventListener(SESSION_EVENT, syncFromStorage);
    };
  }, [syncFromStorage]);

  const user = session?.user ?? null;
  const token = session?.accessToken ?? null;
  const expiresAt = session?.expiresAt ?? null;

  return {
    user,
    token,
    expiresAt,
    isAuthenticated: Boolean(user && token),
    isAdmin: user?.role === UserRole.ADMIN,
    ready,
  };
}
