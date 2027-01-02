"use client";

import { useCallback, useContext, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { QueryClientContext, useMutation } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { clearSession, saveSession, updateSessionUser } from "@/lib/auth/session";
import { resetWsClient } from "@/lib/ws";
import { UserRole } from "@/types/enums";
import { accountKeys } from "@/features/account/hooks";
import {
  clearAdminIntroFlags,
  markAdminIntroPending,
} from "./admin-intro-flag";
import {
  forgotPassword,
  loginUser,
  loginWithGoogle,
  logoutAllDevices,
  logoutUser,
  registerUser,
  resendVerifyEmail,
  resetPassword,
  verifyEmail,
} from "./api";
import type {
  ForgotPasswordRequest,
  GoogleLoginRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  VerifyEmailRequest,
} from "./types";

export function useRegister() {
  return useMutation({
    mutationFn: (body: RegisterRequest) => registerUser(body),
  });
}

export function useLogin() {
  return useMutation({
    mutationFn: (credentials: LoginRequest) => loginUser(credentials),
    onSuccess: (loginResp) => {
      saveSession(loginResp);
      if (
        loginResp.role === UserRole.ADMIN ||
        loginResp.user.role === UserRole.ADMIN
      ) {
        markAdminIntroPending();
      } else {
        clearAdminIntroFlags();
      }
      resetWsClient();
    },
  });
}

export function useGoogleLogin() {
  return useMutation({
    mutationFn: (body: GoogleLoginRequest) => loginWithGoogle(body),
    onSuccess: (loginResp) => {
      saveSession(loginResp);
      if (
        loginResp.role === UserRole.ADMIN ||
        loginResp.user.role === UserRole.ADMIN
      ) {
        markAdminIntroPending();
      } else {
        clearAdminIntroFlags();
      }
      resetWsClient();
    },
  });
}

export function useVerifyEmail() {
  const queryClient = useContext(QueryClientContext);
  return useMutation({
    mutationFn: (body: VerifyEmailRequest) => verifyEmail(body),
    onSuccess: (profile) => {
      updateSessionUser({
        fullName: profile.fullName,
        avatarUrl: profile.avatarUrl,
        emailVerified: profile.emailVerified ?? true,
        hasPassword: profile.hasPassword,
      });
      queryClient?.setQueryData(accountKeys.me(), profile);
      void queryClient?.invalidateQueries({ queryKey: accountKeys.me() });
    },
  });
}

export function useResendVerifyEmail() {
  return useMutation({
    mutationFn: () => resendVerifyEmail(),
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (body: ForgotPasswordRequest) => forgotPassword(body),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (body: ResetPasswordRequest) => resetPassword(body),
  });
}

function useFinalizeClientLogout() {
  const router = useRouter();
  const queryClient = useContext(QueryClientContext);

  return useCallback(() => {
    clearAdminIntroFlags();
    clearSession();
    queryClient?.clear();
    resetWsClient();
    router.push("/login");
  }, [queryClient, router]);
}

/**
 * Đăng xuất thiết bị hiện tại: gọi POST /auth/logout, luôn xóa phiên phía client
 * (kể cả khi lỗi mạng hoặc token hết hạn), xóa cache TanStack Query, đóng WS và về /login.
 */
export function useLogout() {
  const finalizeLogout = useFinalizeClientLogout();
  const inFlightRef = useRef(false);
  const [isPending, setIsPending] = useState(false);

  const logout = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setIsPending(true);
    try {
      await logoutUser();
    } catch {
      // Luôn đăng xuất ở client kể cả lỗi mạng hoặc token đã hết hạn
    } finally {
      finalizeLogout();
      inFlightRef.current = false;
      setIsPending(false);
    }
  }, [finalizeLogout]);

  return { logout, isPending };
}

/**
 * Đăng xuất khỏi mọi thiết bị: gọi POST /auth/logout-all (kèm Bearer token và cookie).
 * Thành công hoặc 401 (token đã hết hạn) sẽ dọn phiên phía client và chuyển về /login;
 * các lỗi khác được ném lại để UI hiển thị thông báo lỗi.
 */
export function useLogoutAll() {
  const finalizeLogout = useFinalizeClientLogout();
  const inFlightRef = useRef(false);
  const [isPending, setIsPending] = useState(false);

  const logoutAll = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setIsPending(true);
    try {
      await logoutAllDevices();
      finalizeLogout();
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.status === 401 || error.code === "UNAUTHORIZED")
      ) {
        finalizeLogout();
        return;
      }
      throw error;
    } finally {
      inFlightRef.current = false;
      setIsPending(false);
    }
  }, [finalizeLogout]);

  return { logoutAll, isPending };
}
