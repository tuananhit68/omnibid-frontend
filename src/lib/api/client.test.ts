// @vitest-environment jsdom
import type { AxiosResponse } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  apiClient,
  ensureValidAccessToken,
  refreshSession,
} from "@/lib/api/client";
import type { LoginResponse } from "@/lib/api/contract";
import type { ApiSuccess } from "@/lib/api/types";
import { SESSION_EVENT, SESSION_KEY, saveSession } from "@/lib/auth/session";
import { UserRole, UserStatus } from "@/types/enums";

function createLoginResponse(
  overrides: Partial<LoginResponse> = {}
): LoginResponse {
  const user = overrides.user ?? {
    id: 1,
    fullName: "Nguyễn Văn A",
    email: "user@omnibid.vn",
    role: UserRole.USER,
    status: UserStatus.ACTIVE,
    avatarUrl: null,
  };
  return {
    accessToken: "jwt-access-token",
    tokenType: "Bearer",
    expiresIn: 900,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    role: user.role,
    user,
    ...overrides,
  };
}

function mockAxiosRefreshSuccess(data: LoginResponse): AxiosResponse<ApiSuccess<LoginResponse>> {
  return {
    data: { success: true, data },
    status: 200,
    statusText: "OK",
    headers: {},
    config: {} as AxiosResponse["config"],
  };
}

describe("refreshSession and multi-tab Web Locks coordination", () => {
  let originalLocksDescriptor: PropertyDescriptor | undefined;

  beforeEach(() => {
    localStorage.clear();
    originalLocksDescriptor = Object.getOwnPropertyDescriptor(
      navigator,
      "locks"
    );
  });

  afterEach(() => {
    if (originalLocksDescriptor) {
      Object.defineProperty(navigator, "locks", originalLocksDescriptor);
    } else {
      Reflect.deleteProperty(navigator, "locks");
    }
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("acquires omnibid-auth-refresh Web Lock and calls POST /auth/refresh when stored session is expiring", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-10T10:00:00Z"));

    saveSession(
      createLoginResponse({
        accessToken: "expiring-token",
        expiresAt: "2026-05-10T10:00:30Z",
      })
    );

    const lockRequest = vi.fn(
      async (_name: string, callback: () => Promise<unknown>) => callback()
    );
    Object.defineProperty(navigator, "locks", {
      configurable: true,
      value: { request: lockRequest },
    });

    const freshLogin = createLoginResponse({
      accessToken: "fresh-token-from-server",
      expiresAt: "2026-05-10T10:15:00Z",
    });
    const requestSpy = vi
      .spyOn(apiClient, "request")
      .mockResolvedValue(mockAxiosRefreshSuccess(freshLogin));

    const result = await refreshSession();

    expect(lockRequest).toHaveBeenCalledTimes(1);
    expect(lockRequest.mock.calls[0]?.[0]).toBe("omnibid-auth-refresh");
    expect(requestSpy).toHaveBeenCalledTimes(1);
    expect(requestSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "POST",
        url: "/auth/refresh",
        withCredentials: true,
      })
    );
    expect(result?.accessToken).toBe("fresh-token-from-server");
  });

  it("reuses session refreshed by another tab inside lock without sending POST /auth/refresh", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-10T10:00:00Z"));

    saveSession(
      createLoginResponse({
        accessToken: "expiring-token",
        expiresAt: "2026-05-10T10:00:30Z",
      })
    );

    const tab2Session = createLoginResponse({
      accessToken: "tab-2-fresh-token",
      expiresAt: "2026-05-10T10:15:00Z",
    });

    const lockRequest = vi.fn(
      async (_name: string, callback: () => Promise<unknown>) => {
        // Simulate Tab 2 finishing its refresh and writing localStorage while Tab 1 waited for the lock
        localStorage.setItem(
          SESSION_KEY,
          JSON.stringify({
            accessToken: tab2Session.accessToken,
            expiresAt: tab2Session.expiresAt,
            user: tab2Session.user,
          })
        );
        return callback();
      }
    );
    Object.defineProperty(navigator, "locks", {
      configurable: true,
      value: { request: lockRequest },
    });

    const requestSpy = vi.spyOn(apiClient, "request");
    const sessionEventListener = vi.fn();
    window.addEventListener(SESSION_EVENT, sessionEventListener);

    const result = await refreshSession();

    expect(lockRequest).toHaveBeenCalledTimes(1);
    expect(requestSpy).not.toHaveBeenCalled();
    expect(result?.accessToken).toBe("tab-2-fresh-token");
    expect(result?.expiresAt).toBe("2026-05-10T10:15:00Z");
    expect(sessionEventListener).toHaveBeenCalledTimes(1);

    window.removeEventListener(SESSION_EVENT, sessionEventListener);
  });

  it("deduplicates concurrent in-tab refreshSession calls to a single lock and API request", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-10T10:00:00Z"));

    const lockRequest = vi.fn(
      async (_name: string, callback: () => Promise<unknown>) => callback()
    );
    Object.defineProperty(navigator, "locks", {
      configurable: true,
      value: { request: lockRequest },
    });

    const freshLogin = createLoginResponse({
      accessToken: "single-flight-token",
      expiresAt: "2026-05-10T10:15:00Z",
    });
    const requestSpy = vi
      .spyOn(apiClient, "request")
      .mockResolvedValue(mockAxiosRefreshSuccess(freshLogin));

    const [res1, res2] = await Promise.all([
      refreshSession(),
      refreshSession(),
    ]);

    expect(lockRequest).toHaveBeenCalledTimes(1);
    expect(requestSpy).toHaveBeenCalledTimes(1);
    expect(res1?.accessToken).toBe("single-flight-token");
    expect(res2?.accessToken).toBe("single-flight-token");
  });

  it("falls back to direct execution when navigator.locks is unavailable", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-10T10:00:00Z"));

    Object.defineProperty(navigator, "locks", {
      configurable: true,
      value: undefined,
    });

    saveSession(
      createLoginResponse({
        accessToken: "still-fresh-token",
        expiresAt: "2026-05-10T10:10:00Z",
      })
    );

    const requestSpy = vi.spyOn(apiClient, "request");

    const skipped = await refreshSession();
    expect(skipped?.accessToken).toBe("still-fresh-token");
    expect(requestSpy).not.toHaveBeenCalled();

    saveSession(
      createLoginResponse({
        accessToken: "almost-expired-token",
        expiresAt: "2026-05-10T10:00:20Z",
      })
    );
    requestSpy.mockResolvedValue(
      mockAxiosRefreshSuccess(
        createLoginResponse({
          accessToken: "refreshed-without-locks",
          expiresAt: "2026-05-10T10:15:00Z",
        })
      )
    );

    const refreshed = await refreshSession();
    expect(requestSpy).toHaveBeenCalledTimes(1);
    expect(refreshed?.accessToken).toBe("refreshed-without-locks");
  });

  it("does not reuse stored token if it matches failedAccessToken", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-10T10:00:00Z"));

    Object.defineProperty(navigator, "locks", {
      configurable: true,
      value: undefined,
    });

    saveSession(
      createLoginResponse({
        accessToken: "rejected-token",
        expiresAt: "2026-05-10T10:10:00Z",
      })
    );

    const requestSpy = vi
      .spyOn(apiClient, "request")
      .mockResolvedValue(
        mockAxiosRefreshSuccess(
          createLoginResponse({
            accessToken: "new-token-after-401",
            expiresAt: "2026-05-10T10:15:00Z",
          })
        )
      );

    const result = await refreshSession({ failedAccessToken: "rejected-token" });

    expect(requestSpy).toHaveBeenCalledTimes(1);
    expect(result?.accessToken).toBe("new-token-after-401");
  });

  it("ensureValidAccessToken returns cached token when valid and refreshes when within buffer", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-10T10:00:00Z"));

    Object.defineProperty(navigator, "locks", {
      configurable: true,
      value: undefined,
    });

    saveSession(
      createLoginResponse({
        accessToken: "cached-valid-token",
        expiresAt: "2026-05-10T10:05:00Z",
      })
    );

    const requestSpy = vi.spyOn(apiClient, "request");
    const validToken = await ensureValidAccessToken(60_000);
    expect(validToken).toBe("cached-valid-token");
    expect(requestSpy).not.toHaveBeenCalled();

    saveSession(
      createLoginResponse({
        accessToken: "near-expiry-token",
        expiresAt: "2026-05-10T10:00:45Z",
      })
    );
    requestSpy.mockResolvedValue(
      mockAxiosRefreshSuccess(
        createLoginResponse({
          accessToken: "renewed-ws-token",
          expiresAt: "2026-05-10T10:15:00Z",
        })
      )
    );

    const renewedToken = await ensureValidAccessToken(60_000);
    expect(requestSpy).toHaveBeenCalledTimes(1);
    expect(renewedToken).toBe("renewed-ws-token");
  });
});
