"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { EmailPreferences } from "@/lib/api/contract";
import { ApiError } from "@/lib/api/types";
import { useSession } from "@/lib/auth/session";
import { getErrorMessage } from "@/lib/errors";
import { useToast } from "@/components/ui/Toast";
import {
  getEmailPreferences,
  updateEmailPreferences,
  type UpdateEmailPreferencesPayload,
} from "./email-prefs-api";

export const emailPreferencesKey = ["me", "email-preferences"] as const;

export function useEmailPreferences() {
  const { isAuthenticated, isAdmin, ready } = useSession();
  return useQuery({
    queryKey: emailPreferencesKey,
    queryFn: getEmailPreferences,
    enabled: ready && isAuthenticated && !isAdmin,
    staleTime: 30_000,
  });
}

export function useUpdateEmailPreferences() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<
    EmailPreferences,
    unknown,
    UpdateEmailPreferencesPayload,
    { previous?: EmailPreferences }
  >({
    mutationFn: updateEmailPreferences,
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: emailPreferencesKey });
      const previous =
        queryClient.getQueryData<EmailPreferences>(emailPreferencesKey);
      queryClient.setQueryData<EmailPreferences>(emailPreferencesKey, {
        ...next,
        updatedAt: previous?.updatedAt ?? null,
      });
      return { previous };
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<EmailPreferences>(emailPreferencesKey, updated);
      toast.success("Đã cập nhật tùy chọn nhận email.");
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(emailPreferencesKey, ctx.previous);
      }
      const message =
        err instanceof ApiError
          ? getErrorMessage(err.code, err.message)
          : getErrorMessage("INTERNAL_ERROR");
      toast.error(message, "Không thể lưu tùy chọn email");
    },
  });
}
