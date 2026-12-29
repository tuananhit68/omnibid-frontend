import { dayjs, VIETNAM_TIMEZONE } from "@/lib/format";
import type { LoginResponse, MessageResponse, UserProfile } from "@/lib/api/contract";
import { UserRole, UserStatus } from "@/types/enums";
import {
  checkLoginRateLimit,
  clearLoginFailures,
  createMockToken,
  recordLoginFailure,
  requireMockAuth,
} from "../auth";
import { getMockDb, mockNowIso, mockNowMs, persistMockDb } from "../db";
import { mockError } from "../errors";
import type { MockUser } from "../seed";

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const ACCESS_TOKEN_TTL_SEC = 15 * 60; // 15 phút (mặc định backend mới)
const MOCK_REFRESH_STORAGE_KEY = "omnibid_mock_refresh_v4";

// Lưu mock OTP EMAIL_VERIFY theo userId cho chế độ mock (mã mặc định 123456)
const mockEmailVerifyOtp = new Map<number, string>();

interface MockRefreshState {
  userId: number;
  tokenVersion: number;
  familyId: string;
}

function saveMockRefreshState(state: MockRefreshState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(MOCK_REFRESH_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function readMockRefreshState(): MockRefreshState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(MOCK_REFRESH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as MockRefreshState;
  } catch {
    return null;
  }
}

export function clearMockRefreshState() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(MOCK_REFRESH_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function buildLoginResponse(user: MockUser): LoginResponse {
  const expiresIn = ACCESS_TOKEN_TTL_SEC;
  const expiresAt = dayjs(mockNowMs() + expiresIn * 1000)
    .tz(VIETNAM_TIMEZONE)
    .format();

  return {
    accessToken: createMockToken(user),
    tokenType: "Bearer",
    expiresIn,
    expiresAt,
    role: user.role,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      status: user.status,
      avatarUrl: user.avatarUrl,
      emailVerified: user.emailVerified ?? true,
      hasPassword: user.hasPassword ?? true,
      warningCount: user.warningCount ?? 0,
      bannedAt: user.bannedAt ?? null,
      banReason: user.banReason ?? null,
    },
  };
}

export function toUserProfile(user: MockUser): UserProfile {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    status: user.status,
    avatarUrl: user.avatarUrl,
    emailVerified: user.emailVerified ?? true,
    hasPassword: user.hasPassword ?? true,
    warningCount: user.warningCount ?? 0,
    maxWarningsBeforeBan: 3,
    bannedAt: user.bannedAt ?? null,
    banReason: user.banReason ?? null,
    phoneNumber: user.phoneNumber,
    address: user.address,
    createdAt: user.createdAt,
  };
}

export function handleRegister(body: Record<string, unknown>): UserProfile {
  const fullName = String(body.fullName ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const phoneNumber = String(body.phoneNumber ?? "").trim();

  const fields: Record<string, string> = {};
  if (!fullName || fullName.length < 2) {
    fields.fullName = "Họ tên phải có ít nhất 2 ký tự";
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fields.email = "Email không hợp lệ";
  }
  if (!PASSWORD_REGEX.test(password)) {
    fields.password = "Mật khẩu tối thiểu 8 ký tự, gồm chữ hoa, chữ thường và chữ số";
  }
  if (!phoneNumber || phoneNumber.length < 9) {
    fields.phoneNumber = "Số điện thoại không hợp lệ";
  }

  const db = getMockDb();
  if (!fields.email && db.users.some((u) => u.email.toLowerCase() === email)) {
    fields.email = "Email này đã được sử dụng";
  }

  if (Object.keys(fields).length > 0) {
    throw mockError("VALIDATION_ERROR", "Dữ liệu đầu vào không hợp lệ", { fields });
  }

  const newUser: MockUser = {
    id: db.nextIds.user++,
    fullName,
    email,
    password,
    phoneNumber,
    address: null,
    role: UserRole.USER,
    status: UserStatus.ACTIVE,
    avatarUrl: null,
    emailVerified: false,
    hasPassword: true,
    tokenVersion: 1,
    createdAt: mockNowIso(),
  };

  db.users.push(newUser);
  mockEmailVerifyOtp.set(newUser.id, "123456");
  persistMockDb();
  return toUserProfile(newUser);
}

export function handleLogin(body: Record<string, unknown>): LoginResponse {
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (!email || !password) {
    throw mockError("VALIDATION_ERROR", "Vui lòng nhập email và mật khẩu", {
      fields: {
        ...(!email ? { email: "Vui lòng nhập email" } : {}),
        ...(!password ? { password: "Vui lòng nhập mật khẩu" } : {}),
      },
    });
  }

  checkLoginRateLimit(email);

  const db = getMockDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);

  if (!user || user.password !== password) {
    recordLoginFailure(email);
    throw mockError("UNAUTHORIZED", "Email hoặc mật khẩu không đúng");
  }

  if (user.status === UserStatus.BANNED) {
    throw mockError("ACCOUNT_BANNED", user.banReason ?? undefined);
  }

  clearLoginFailures(email);

  saveMockRefreshState({
    userId: user.id,
    tokenVersion: user.tokenVersion,
    familyId: `fam-${user.id}-${mockNowMs()}`,
  });

  return buildLoginResponse(user);
}

export function handleRefresh(): LoginResponse {
  const state = readMockRefreshState();
  if (!state) {
    throw mockError("UNAUTHORIZED", "Phiên đăng nhập đã hết hạn");
  }

  const db = getMockDb();
  const user = db.users.find((u) => u.id === state.userId);
  if (!user || user.tokenVersion !== state.tokenVersion) {
    clearMockRefreshState();
    throw mockError("UNAUTHORIZED", "Phiên đăng nhập không còn hợp lệ");
  }
  if (user.status === UserStatus.BANNED) {
    clearMockRefreshState();
    throw mockError("ACCOUNT_BANNED");
  }

  // Rotate trong cùng family_id
  saveMockRefreshState({
    userId: user.id,
    tokenVersion: user.tokenVersion,
    familyId: state.familyId,
  });

  return buildLoginResponse(user);
}

export function handleLogout(authHeader?: string): MessageResponse {
  requireMockAuth(authHeader);
  clearMockRefreshState();
  return {
    message: "Đăng xuất khỏi thiết bị hiện tại thành công",
  };
}

export function handleLogoutAll(authHeader?: string): MessageResponse {
  const user = requireMockAuth(authHeader);
  user.tokenVersion += 1;
  clearMockRefreshState();
  persistMockDb();
  return {
    message: "Đăng xuất thành công, mọi phiên đăng nhập của tài khoản đã kết thúc",
  };
}

export function handleGoogleLogin(body: Record<string, unknown>): LoginResponse {
  const idToken = String(body.idToken ?? "").trim();
  if (!idToken) {
    throw mockError("INVALID_GOOGLE_TOKEN");
  }

  const db = getMockDb();
  const googleEmail = "google.user@omnibid.vn";
  let user = db.users.find((u) => u.email.toLowerCase() === googleEmail);

  if (!user) {
    user = {
      id: db.nextIds.user++,
      fullName: "Người dùng Google",
      email: googleEmail,
      password: "",
      phoneNumber: null,
      address: null,
      role: UserRole.USER,
      status: UserStatus.ACTIVE,
      avatarUrl: null,
      emailVerified: false,
      hasPassword: false,
      tokenVersion: 1,
      createdAt: mockNowIso(),
    };
    db.users.push(user);
    mockEmailVerifyOtp.set(user.id, "123456");
    persistMockDb();
  }

  if (user.status === UserStatus.BANNED) {
    throw mockError("ACCOUNT_BANNED", user.banReason ?? undefined);
  }

  if (user.hasPassword !== false && user.emailVerified === false) {
    throw mockError("OAUTH_EMAIL_CONFLICT_UNVERIFIED");
  }

  saveMockRefreshState({
    userId: user.id,
    tokenVersion: user.tokenVersion,
    familyId: `fam-${user.id}-${mockNowMs()}`,
  });

  return buildLoginResponse(user);
}

export function handleVerifyEmail(
  authHeader: string | undefined,
  body: Record<string, unknown>
): UserProfile {
  const user = requireMockAuth(authHeader);
  if (user.emailVerified !== false) {
    throw mockError("EMAIL_ALREADY_VERIFIED");
  }

  const code = String(body.code ?? "").trim();
  if (!/^\d{6}$/.test(code) || code === "000000") {
    throw mockError("INVALID_OR_EXPIRED_OTP");
  }

  user.emailVerified = true;
  mockEmailVerifyOtp.delete(user.id);
  persistMockDb();
  return toUserProfile(user);
}

export function handleResendVerifyEmail(
  authHeader?: string
): MessageResponse {
  const user = requireMockAuth(authHeader);
  if (user.emailVerified !== false) {
    throw mockError("EMAIL_ALREADY_VERIFIED");
  }

  mockEmailVerifyOtp.set(user.id, "123456");
  return {
    message: "Đã gửi lại mã xác minh 6 chữ số tới email của bạn",
  };
}

export function handleForgotPassword(
  body: Record<string, unknown>
): MessageResponse {
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw mockError("VALIDATION_ERROR", "Dữ liệu đầu vào không hợp lệ", {
      fields: { email: "Email không hợp lệ" },
    });
  }

  return {
    message:
      "Nếu email tồn tại trong hệ thống, mã xác minh 6 chữ số đã được gửi tới hộp thư của bạn",
  };
}

export function handleResetPassword(
  body: Record<string, unknown>
): MessageResponse {
  const email = String(body.email ?? "").trim().toLowerCase();
  const code = String(body.code ?? "").trim();
  const newPassword = String(body.newPassword ?? "");

  const fields: Record<string, string> = {};
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fields.email = "Email không hợp lệ";
  }
  if (!/^\d{6}$/.test(code)) {
    fields.code = "Mã xác minh phải gồm 6 chữ số";
  }
  if (!PASSWORD_REGEX.test(newPassword)) {
    fields.newPassword =
      "Mật khẩu tối thiểu 8 ký tự, gồm chữ hoa, chữ thường và chữ số";
  }

  if (Object.keys(fields).length > 0) {
    throw mockError("VALIDATION_ERROR", "Dữ liệu đầu vào không hợp lệ", {
      fields,
    });
  }

  if (code === "000000") {
    throw mockError("INVALID_OR_EXPIRED_OTP");
  }

  const db = getMockDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (user) {
    user.password = newPassword;
    user.hasPassword = true;
    user.tokenVersion += 1;
    clearMockRefreshState();
    persistMockDb();
  }

  return {
    message: "Đặt lại mật khẩu thành công, vui lòng đăng nhập lại",
  };
}
