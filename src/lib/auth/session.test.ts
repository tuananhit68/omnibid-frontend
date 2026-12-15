// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LoginResponse, UserSummary } from "@/lib/api/contract";
import {
  clearSession,
  getAccessToken,
  getStoredSession,
  isSessionExpired,
  saveSession,
  subscribeSessionChange,
  updateSessionUser,
} from "@/lib/auth/session";
import { UserRole, UserStatus } from "@/types/enums";

const SESSION_KEY = "omnibid_session_v4";
const COOKIE_AUTH = "omnibid_auth";
const COOKIE_ROLE = "omnibid_role";
const SESSION_EVENT = "omnibid:session-change";

function createUser(overrides: Partial<UserSummary> = {}): UserSummary {
  return {
    id: 1,
    fullName: "Nguyễn Văn A",
    email: "user@omnibid.vn",
    role: UserRole.USER,
    status: UserStatus.ACTIVE,
    avatarUrl: null,
    ...overrides,
  };
}

function createLoginResponse(
  overrides: Partial<LoginResponse> = {}
): LoginResponse {
  const user = overrides.user ?? createUser();
  return {
    accessToken: "jwt-access-token-123",
    tokenType: "Bearer",
    expiresIn: 900,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    role: user.role,
    user,
    ...overrides,
  };
}

function expireAllTestCookies() {
  for (const name of [COOKIE_AUTH, COOKIE_ROLE, "omnibid_token"]) {
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
  }
}

describe("session storage and token helpers", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    expireAllTestCookies();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe("isSessionExpired", () => {
    it("returns false when expiresAt is in the future", () => {
      // Arrange
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-05-10T10:00:00Z"));
      const future = "2026-05-10T10:05:00Z";

      // Act
      const result = isSessionExpired(future);

      // Assert
      expect(result).toBe(false);
    });

    it("returns true when expiresAt is in the past or equal to current time", () => {
      // Arrange
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-05-10T10:00:00Z"));

      // Act
      const pastResult = isSessionExpired("2026-05-10T09:59:59Z");
      const exactResult = isSessionExpired("2026-05-10T10:00:00Z");

      // Assert
      expect(pastResult).toBe(true);
      expect(exactResult).toBe(true);
    });

    it("accounts for bufferMs when checking near-expiry timestamps", () => {
      // Arrange
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-05-10T10:00:00Z"));
      const thirtySecondsLater = "2026-05-10T10:00:30Z";

      // Act
      const expiredWithLargeBuffer = isSessionExpired(thirtySecondsLater, 60_000);
      const expiredAtExactBuffer = isSessionExpired(thirtySecondsLater, 30_000);
      const validWithSmallBuffer = isSessionExpired(thirtySecondsLater, 10_000);

      // Assert
      expect(expiredWithLargeBuffer).toBe(true);
      expect(expiredAtExactBuffer).toBe(true);
      expect(validWithSmallBuffer).toBe(false);
    });

    it("returns false when expiresAt is invalid or empty string", () => {
      // Arrange & Act & Assert
      expect(isSessionExpired("not-a-date")).toBe(false);
      expect(isSessionExpired("")).toBe(false);
    });
  });

  describe("saveSession", () => {
    it("persists session in localStorage, sets auth/role flag cookies without JWT, and dispatches change event for USER", () => {
      // Arrange
      const login = createLoginResponse({
        accessToken: "secret-jwt-user",
        user: createUser({ role: UserRole.USER }),
      });
      const eventListener = vi.fn();
      window.addEventListener(SESSION_EVENT, eventListener);

      // Act
      saveSession(login);

      // Assert
      const storedRaw = localStorage.getItem(SESSION_KEY);
      expect(storedRaw).not.toBeNull();
      expect(JSON.parse(storedRaw!)).toEqual({
        accessToken: "secret-jwt-user",
        expiresAt: login.expiresAt,
        user: login.user,
      });
      expect(document.cookie).toContain(`${COOKIE_AUTH}=1`);
      expect(document.cookie).toContain(`${COOKIE_ROLE}=USER`);
      expect(document.cookie).not.toContain("secret-jwt-user");
      expect(eventListener).toHaveBeenCalledTimes(1);

      window.removeEventListener(SESSION_EVENT, eventListener);
    });

    it("sets omnibid_role=ADMIN cookie when saving an ADMIN session", () => {
      // Arrange
      const adminUser = createUser({ id: 99, role: UserRole.ADMIN });
      const login = createLoginResponse({ user: adminUser });

      // Act
      saveSession(login);

      // Assert
      expect(document.cookie).toContain(`${COOKIE_AUTH}=1`);
      expect(document.cookie).toContain(`${COOKIE_ROLE}=ADMIN`);
    });
  });

  describe("getStoredSession", () => {
    it("returns null when localStorage has no session", () => {
      // Arrange & Act
      const session = getStoredSession();

      // Assert
      expect(session).toBeNull();
    });

    it("returns parsed session after saveSession", () => {
      // Arrange
      const login = createLoginResponse();
      saveSession(login);

      // Act
      const session = getStoredSession();

      // Assert
      expect(session).toEqual({
        accessToken: login.accessToken,
        expiresAt: login.expiresAt,
        user: login.user,
      });
    });

    it("returns null when stored JSON is malformed", () => {
      // Arrange
      localStorage.setItem(SESSION_KEY, "{corrupted-json");

      // Act
      const session = getStoredSession();

      // Assert
      expect(session).toBeNull();
    });

    it("returns null when stored object is missing accessToken or user", () => {
      // Arrange
      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ expiresAt: "2026-05-10T12:00:00Z", user: createUser() })
      );

      // Act
      const missingToken = getStoredSession();

      // Arrange 2
      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ accessToken: "abc", expiresAt: "2026-05-10T12:00:00Z" })
      );

      // Act 2
      const missingUser = getStoredSession();

      // Assert
      expect(missingToken).toBeNull();
      expect(missingUser).toBeNull();
    });
  });

  describe("getAccessToken", () => {
    it("returns null when no session is stored", () => {
      // Arrange & Act
      const token = getAccessToken();

      // Assert
      expect(token).toBeNull();
    });

    it("returns accessToken when session is stored and not expired", () => {
      // Arrange
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-05-10T10:00:00Z"));
      const login = createLoginResponse({
        accessToken: "valid-token",
        expiresAt: "2026-05-10T10:15:00Z",
      });
      saveSession(login);

      // Act
      const token = getAccessToken();

      // Assert
      expect(token).toBe("valid-token");
    });

    it("returns null when stored session is expired without deleting stored session", () => {
      // Arrange
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-05-10T10:20:00Z"));
      const login = createLoginResponse({
        accessToken: "expired-token",
        expiresAt: "2026-05-10T10:15:00Z",
      });
      saveSession(login);

      // Act
      const token = getAccessToken();

      // Assert
      expect(token).toBeNull();
      expect(getStoredSession()).not.toBeNull();
    });
  });

  describe("updateSessionUser", () => {
    it("does nothing when no session exists", () => {
      // Arrange
      const eventListener = vi.fn();
      window.addEventListener(SESSION_EVENT, eventListener);

      // Act
      updateSessionUser({ fullName: "Updated Name" });

      // Assert
      expect(getStoredSession()).toBeNull();
      expect(eventListener).not.toHaveBeenCalled();

      window.removeEventListener(SESSION_EVENT, eventListener);
    });

    it("merges user patch into stored session, updates role cookie, and dispatches change event", () => {
      // Arrange
      saveSession(createLoginResponse({ user: createUser({ fullName: "Old Name" }) }));
      const eventListener = vi.fn();
      window.addEventListener(SESSION_EVENT, eventListener);

      // Act
      updateSessionUser({
        fullName: "New Name",
        avatarUrl: "https://cdn.omnibid.vn/avatar.png",
        role: UserRole.ADMIN,
      });

      // Assert
      const updated = getStoredSession();
      expect(updated?.user.fullName).toBe("New Name");
      expect(updated?.user.avatarUrl).toBe("https://cdn.omnibid.vn/avatar.png");
      expect(updated?.user.role).toBe(UserRole.ADMIN);
      expect(document.cookie).toContain(`${COOKIE_ROLE}=ADMIN`);
      expect(eventListener).toHaveBeenCalledTimes(1);

      window.removeEventListener(SESSION_EVENT, eventListener);
    });
  });

  describe("clearSession", () => {
    it("removes current and legacy storage keys, clears cookies, and dispatches change event", () => {
      // Arrange
      saveSession(createLoginResponse());
      localStorage.setItem("omnibid_token", "legacy-ls-token");
      localStorage.setItem("omnibid_user", "legacy-ls-user");
      sessionStorage.setItem("omnibid_token", "legacy-ss-token");
      sessionStorage.setItem("omnibid_user", "legacy-ss-user");
      document.cookie = "omnibid_token=legacy-cookie-token; path=/";
      const eventListener = vi.fn();
      window.addEventListener(SESSION_EVENT, eventListener);

      // Act
      clearSession();

      // Assert
      expect(localStorage.getItem(SESSION_KEY)).toBeNull();
      expect(localStorage.getItem("omnibid_token")).toBeNull();
      expect(localStorage.getItem("omnibid_user")).toBeNull();
      expect(sessionStorage.getItem("omnibid_token")).toBeNull();
      expect(sessionStorage.getItem("omnibid_user")).toBeNull();
      expect(document.cookie).not.toContain(`${COOKIE_AUTH}=`);
      expect(document.cookie).not.toContain(`${COOKIE_ROLE}=`);
      expect(document.cookie).not.toContain("omnibid_token=");
      expect(getStoredSession()).toBeNull();
      expect(getAccessToken()).toBeNull();
      expect(eventListener).toHaveBeenCalledTimes(1);

      window.removeEventListener(SESSION_EVENT, eventListener);
    });
  });

  describe("cross-tab storage sync", () => {
    it("notifies subscribers and dispatches SESSION_EVENT when another tab updates omnibid_session_v4", () => {
      const subscriber = vi.fn();
      const eventListener = vi.fn();
      const unsubscribe = subscribeSessionChange(subscriber);
      window.addEventListener(SESSION_EVENT, eventListener);

      const newSession = {
        accessToken: "tab-2-fresh-token",
        expiresAt: "2026-05-10T10:30:00Z",
        user: createUser(),
      };
      const serialized = JSON.stringify(newSession);
      localStorage.setItem(SESSION_KEY, serialized);

      window.dispatchEvent(
        new StorageEvent("storage", {
          key: SESSION_KEY,
          newValue: serialized,
        })
      );

      expect(eventListener).toHaveBeenCalledTimes(1);
      expect(subscriber).toHaveBeenCalledTimes(1);
      expect(subscriber).toHaveBeenCalledWith(newSession);

      window.removeEventListener(SESSION_EVENT, eventListener);
      unsubscribe();
    });

    it("notifies subscribers with null when another tab removes omnibid_session_v4 or clears storage", () => {
      saveSession(createLoginResponse());
      const subscriber = vi.fn();
      const unsubscribe = subscribeSessionChange(subscriber);

      localStorage.removeItem(SESSION_KEY);
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: SESSION_KEY,
          newValue: null,
        })
      );

      localStorage.clear();
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: null,
          newValue: null,
        })
      );

      expect(subscriber).toHaveBeenCalledTimes(2);
      expect(subscriber).toHaveBeenNthCalledWith(1, null);
      expect(subscriber).toHaveBeenNthCalledWith(2, null);

      unsubscribe();
    });

    it("ignores storage events for unrelated keys", () => {
      const subscriber = vi.fn();
      const eventListener = vi.fn();
      const unsubscribe = subscribeSessionChange(subscriber);
      window.addEventListener(SESSION_EVENT, eventListener);

      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "other_key",
          newValue: "123",
        })
      );

      expect(eventListener).not.toHaveBeenCalled();
      expect(subscriber).not.toHaveBeenCalled();

      window.removeEventListener(SESSION_EVENT, eventListener);
      unsubscribe();
    });
  });
});
