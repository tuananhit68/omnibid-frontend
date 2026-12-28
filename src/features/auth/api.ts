import { apiRequest } from "@/lib/api/client";
import type { LoginResponse, MessageResponse, UserProfile } from "@/lib/api/contract";
import type {
  ForgotPasswordRequest,
  GoogleLoginRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  VerifyEmailRequest,
} from "./types";

export async function registerUser(body: RegisterRequest): Promise<UserProfile> {
  return apiRequest<UserProfile>({
    method: "POST",
    url: "/auth/register",
    data: body,
  });
}

export async function loginUser(body: LoginRequest): Promise<LoginResponse> {
  return apiRequest<LoginResponse>({
    method: "POST",
    url: "/auth/login",
    data: body,
  });
}

export async function refreshUserSession(): Promise<LoginResponse> {
  return apiRequest<LoginResponse>({
    method: "POST",
    url: "/auth/refresh",
  });
}

export async function logoutUser(): Promise<MessageResponse> {
  return apiRequest<MessageResponse>({
    method: "POST",
    url: "/auth/logout",
    withCredentials: true,
  });
}

export async function logoutAllDevices(): Promise<MessageResponse> {
  return apiRequest<MessageResponse>({
    method: "POST",
    url: "/auth/logout-all",
    withCredentials: true,
  });
}

export async function loginWithGoogle(
  body: GoogleLoginRequest
): Promise<LoginResponse> {
  return apiRequest<LoginResponse>({
    method: "POST",
    url: "/auth/google",
    data: body,
    withCredentials: true,
  });
}

export async function verifyEmail(
  body: VerifyEmailRequest
): Promise<UserProfile> {
  return apiRequest<UserProfile>({
    method: "POST",
    url: "/auth/verify-email",
    data: body,
  });
}

export async function resendVerifyEmail(): Promise<MessageResponse> {
  return apiRequest<MessageResponse>({
    method: "POST",
    url: "/auth/verify-email/resend",
  });
}

export async function forgotPassword(
  body: ForgotPasswordRequest
): Promise<MessageResponse> {
  return apiRequest<MessageResponse>({
    method: "POST",
    url: "/auth/forgot-password",
    data: body,
  });
}

export async function resetPassword(
  body: ResetPasswordRequest
): Promise<MessageResponse> {
  return apiRequest<MessageResponse>({
    method: "POST",
    url: "/auth/reset-password",
    data: body,
    withCredentials: true,
  });
}
