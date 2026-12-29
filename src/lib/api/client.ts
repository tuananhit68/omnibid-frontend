import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { getErrorMessage, isErrorCode, type ErrorCode } from "@/lib/errors";
import {
  clearSession,
  getAccessToken,
  getStoredSession,
  isSessionExpired,
  notifySessionChange,
  saveSession,
  type StoredSession,
} from "@/lib/auth/session";
import { validateEndpointResponse, type LoginResponse } from "./contract";
import { ApiError, type ApiFailure, type ApiSuccess } from "./types";

export const API_MODE =
  process.env.NEXT_PUBLIC_API_MODE === "mock" ? "mock" : "live";

export const IS_MOCK_MODE = API_MODE === "mock";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

export const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const isBrowser = () => typeof window !== "undefined";

function isLoginEndpoint(url?: string): boolean {
  if (!url) return false;
  const path = url.split("?")[0];
  return (
    path === "/auth/login" ||
    path.endsWith("/auth/login") ||
    path === "/auth/google" ||
    path.endsWith("/auth/google") ||
    path === "/auth/forgot-password" ||
    path.endsWith("/auth/forgot-password") ||
    path === "/auth/reset-password" ||
    path.endsWith("/auth/reset-password")
  );
}

function isLogoutEndpoint(url?: string): boolean {
  if (!url) return false;
  const path = url.split("?")[0];
  return (
    path === "/auth/logout" ||
    path.endsWith("/auth/logout") ||
    path === "/auth/logout-all" ||
    path.endsWith("/auth/logout-all")
  );
}

function isRefreshEndpoint(url?: string): boolean {
  if (!url) return false;
  const path = url.split("?")[0];
  return path === "/auth/refresh" || path.endsWith("/auth/refresh");
}

function redirectToLogin(query: string) {
  if (!isBrowser()) return;
  const pathname = window.location.pathname;
  if (pathname.startsWith("/login")) return;
  window.location.href = `/login?${query}`;
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    Accept: "application/json",
  },
});

// Gắn adapter mock động khi chạy ở chế độ mock
if (IS_MOCK_MODE) {
  apiClient.defaults.adapter = async (config) => {
    const { mockAdapter } = await import("@/mocks/adapter");
    return mockAdapter(config);
  };
}

// Single-flight refresh lock: tránh gửi đồng thời nhiều POST /auth/refresh gây false reuse detection
const AUTH_REFRESH_LOCK_NAME = "omnibid-auth-refresh";
const REFRESH_VALID_BUFFER_MS = 60_000;
let activeRefreshPromise: Promise<LoginResponse | null> | null = null;

function storedSessionToLoginResponse(session: StoredSession): LoginResponse {
  const expiryMs = Date.parse(session.expiresAt);
  const expiresIn = Number.isNaN(expiryMs)
    ? 0
    : Math.max(0, Math.floor((expiryMs - Date.now()) / 1000));
  return {
    accessToken: session.accessToken,
    tokenType: "Bearer",
    expiresIn,
    expiresAt: session.expiresAt,
    role: session.user.role,
    user: session.user,
  };
}

async function withAuthRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  if (locks && typeof locks.request === "function") {
    return locks.request(AUTH_REFRESH_LOCK_NAME, async () => task());
  }
  return task();
}

export async function refreshSession(options?: {
  failedAccessToken?: string;
}): Promise<LoginResponse | null> {
  if (!isBrowser()) return null;
  if (activeRefreshPromise) return activeRefreshPromise;

  activeRefreshPromise = (async () => {
    try {
      return await withAuthRefreshLock(async () => {
        const stored = getStoredSession();
        if (
          stored &&
          !isSessionExpired(stored.expiresAt, REFRESH_VALID_BUFFER_MS) &&
          stored.accessToken !== options?.failedAccessToken
        ) {
          notifySessionChange();
          return storedSessionToLoginResponse(stored);
        }

        const response = await apiClient.request<ApiSuccess<LoginResponse>>({
          method: "POST",
          url: "/auth/refresh",
          withCredentials: true,
        });
        const loginData = response.data.data;
        if (loginData?.accessToken && loginData?.user) {
          saveSession(loginData);
          return loginData;
        }
        return null;
      });
    } catch {
      return null;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

/**
 * Đảm bảo có accessToken còn hạn (tự gọi single-flight /auth/refresh nếu sắp hết hạn).
 * Dùng cho WebSocket CONNECT và các tác vụ cần JWT tươi.
 */
export async function ensureValidAccessToken(bufferMs = 60_000): Promise<string | null> {
  const session = getStoredSession();
  if (!session) return null;
  if (!isSessionExpired(session.expiresAt, bufferMs)) {
    return session.accessToken;
  }
  const refreshed = await refreshSession();
  return refreshed?.accessToken ?? null;
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

// Request interceptor: gắn Bearer token; giữ nguyên boundary khi gửi FormData
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = isRefreshEndpoint(config.url) ? null : getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      if (config.headers) {
        delete config.headers["Content-Type"];
      }
    } else if (config.headers && !config.headers["Content-Type"] && config.data !== undefined) {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: unwrap envelope v4, xử lý 401/403 toàn cục, chuẩn hóa ApiError
apiClient.interceptors.response.use(
  (response: AxiosResponse<ApiSuccess<unknown> | ApiFailure>) => {
    const body = response.data;

    if (body && typeof body === "object" && "success" in body) {
      if (body.success === false) {
        const failure = body as ApiFailure;
        const code: ErrorCode = isErrorCode(failure.error?.code)
          ? failure.error.code
          : "INTERNAL_ERROR";
        const details = failure.error?.details;
        const fieldErrors =
          (code === "VALIDATION_ERROR" ||
            code === "CUSTOM_CATEGORY_NAME_REQUIRED" ||
            code === "INVALID_CUSTOM_CATEGORY_NAME") &&
          details &&
          typeof details.fields === "object" &&
          details.fields !== null
            ? (details.fields as Record<string, string>)
            : undefined;

        throw new ApiError({
          status: response.status,
          code,
          message: getErrorMessage(code, failure.error?.message),
          details,
          fieldErrors,
        });
      }

      if (!IS_MOCK_MODE) {
        validateEndpointResponse(response.config.method, response.config.url, body.data);
      }

      return response;
    }

    return response;
  },
  async (error: AxiosError<ApiFailure>) => {
    if (error instanceof ApiError) {
      return Promise.reject(error);
    }

    if (!error.response) {
      return Promise.reject(
        new ApiError({
          status: 0,
          code: "NETWORK_ERROR",
          message: getErrorMessage("NETWORK_ERROR"),
        })
      );
    }

    const { status, data } = error.response;
    const rawCode = data?.error?.code;
    const code: ErrorCode = isErrorCode(rawCode)
      ? rawCode
      : status === 401
        ? "UNAUTHORIZED"
        : status === 403
          ? "FORBIDDEN"
          : status === 404
            ? "NOT_FOUND"
            : status === 413
              ? "PAYLOAD_TOO_LARGE"
              : status === 429
                ? "TOO_MANY_REQUESTS"
                : status === 503
                  ? "SERVICE_UNAVAILABLE"
                  : "INTERNAL_ERROR";

    const details = data?.error?.details;
    const fieldErrors =
      (code === "VALIDATION_ERROR" ||
        code === "CUSTOM_CATEGORY_NAME_REQUIRED" ||
        code === "INVALID_CUSTOM_CATEGORY_NAME") &&
      details &&
      typeof details.fields === "object" &&
      details.fields !== null
        ? (details.fields as Record<string, string>)
        : undefined;

    const originalConfig = error.config as RetryableRequestConfig | undefined;
    const url = originalConfig?.url;

    // 403 ACCOUNT_BANNED ở bất kỳ request nào → xóa phiên & về /login?reason=banned (kèm lý do nếu BE trả)
    if (status === 403 && code === "ACCOUNT_BANNED") {
      clearSession();
      if (!isLoginEndpoint(url)) {
        const banMsg = data?.error?.message?.trim();
        const query = banMsg
          ? `reason=banned&message=${encodeURIComponent(banMsg)}`
          : "reason=banned";
        redirectToLogin(query);
      }
    }

    // 401 UNAUTHORIZED → thử refresh 1 lần bằng HttpOnly cookie (single-flight), nếu thất bại mới logout
    if (
      status === 401 &&
      !isLoginEndpoint(url) &&
      !isLogoutEndpoint(url) &&
      !isRefreshEndpoint(url)
    ) {
      if (originalConfig && !originalConfig._retry && getStoredSession()) {
        originalConfig._retry = true;
        const authHeader = originalConfig.headers?.Authorization;
        const failedAccessToken =
          typeof authHeader === "string" && authHeader.startsWith("Bearer ")
            ? authHeader.slice("Bearer ".length)
            : undefined;
        const refreshed = await refreshSession(
          failedAccessToken ? { failedAccessToken } : undefined
        );
        if (refreshed?.accessToken) {
          originalConfig.headers = originalConfig.headers ?? {};
          originalConfig.headers.Authorization = `Bearer ${refreshed.accessToken}`;
          return apiClient.request(originalConfig);
        }
      }

      clearSession();
      if (isBrowser()) {
        const currentPath = window.location.pathname + window.location.search;
        redirectToLogin(`redirect=${encodeURIComponent(currentPath)}`);
      }
    }

    const isPasswordLogin =
      Boolean(url) &&
      (url!.split("?")[0] === "/auth/login" ||
        url!.split("?")[0].endsWith("/auth/login"));

    const message =
      status === 401 && isPasswordLogin
        ? "Email hoặc mật khẩu không đúng"
        : getErrorMessage(code, data?.error?.message);

    return Promise.reject(
      new ApiError({
        status,
        code,
        message,
        details,
        fieldErrors,
      })
    );
  }
);

/**
 * Helper trích xuất độ lệch đồng hồ từ header Date của response (ms).
 */
export function extractServerOffsetMs(headers?: Record<string, unknown>): number {
  const rawDate = headers?.date ?? headers?.Date;
  if (typeof rawDate !== "string") return 0;
  const serverMs = Date.parse(rawDate);
  if (Number.isNaN(serverMs)) return 0;
  return serverMs - Date.now();
}

export async function apiRequest<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.request<ApiSuccess<T>>(config);
  return response.data.data;
}

export async function apiRequestWithMeta<T>(
  config: AxiosRequestConfig
): Promise<{ data: T; serverOffsetMs: number }> {
  const response = await apiClient.request<ApiSuccess<T>>(config);
  return {
    data: response.data.data,
    serverOffsetMs: extractServerOffsetMs(
      response.headers as Record<string, unknown>
    ),
  };
}
