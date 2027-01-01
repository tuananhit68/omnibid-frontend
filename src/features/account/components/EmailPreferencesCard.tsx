"use client";

import { Mail } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { ApiError } from "@/lib/api/types";
import { getErrorMessage } from "@/lib/errors";
import type { UpdateEmailPreferencesPayload } from "../email-prefs-api";
import {
  useEmailPreferences,
  useUpdateEmailPreferences,
} from "../email-prefs-hooks";

type PrefKey = keyof UpdateEmailPreferencesPayload;

const EMAIL_PREF_ITEMS: Array<{
  key: PrefKey;
  title: string;
  description: string;
}> = [
  {
    key: "leaderEndingSoonEmail",
    title: "Nhắc khi sắp hết giờ và bạn đang dẫn đầu",
    description:
      "Nhận email trước khi phiên đấu giá bạn đang dẫn đầu chuẩn bị kết thúc.",
  },
  {
    key: "watchlistOpeningSoonEmail",
    title: "Nhắc trước giờ mở phiên đang theo dõi",
    description:
      "Nhận email nhắc trước khi phiên trong danh sách theo dõi bắt đầu nhận đặt giá.",
  },
  {
    key: "newReviewEmail",
    title: "Thông báo khi nhận được đánh giá mới",
    description:
      "Nhận email khi người mua hoặc người bán gửi đánh giá cho đơn hàng đã hoàn tất.",
  },
  {
    key: "savedSearchEmail",
    title: "Phiên mới khớp bộ lọc tìm kiếm đã lưu",
    description:
      "Nhận email khi có phiên đấu giá mới phù hợp với các bộ lọc bạn đã lưu (mặc định tắt).",
  },
];

export function EmailPreferencesCard() {
  const { data, isLoading, isError, error, refetch } = useEmailPreferences();
  const updateMutation = useUpdateEmailPreferences();

  const handleToggle = (key: PrefKey) => {
    if (!data || updateMutation.isPending) return;
    const nextPayload: UpdateEmailPreferencesPayload = {
      leaderEndingSoonEmail: data.leaderEndingSoonEmail,
      watchlistOpeningSoonEmail: data.watchlistOpeningSoonEmail,
      newReviewEmail: data.newReviewEmail,
      savedSearchEmail: data.savedSearchEmail,
      [key]: !data[key],
    };
    updateMutation.mutate(nextPayload);
  };

  return (
    <Card className="space-y-5">
      <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-4">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
            <Mail className="size-5" aria-hidden="true" />
          </span>
          <div className="space-y-0.5">
            <h2 className="text-h3 text-text">Tùy chọn nhận email</h2>
            <p className="text-small text-text-secondary">
              Chọn các loại email thông báo bổ sung bạn muốn nhận qua hộp thư.
            </p>
          </div>
        </div>
        {updateMutation.isPending && (
          <span className="text-caption text-text-tertiary whitespace-nowrap">
            Đang lưu…
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : isError || !data ? (
        <ErrorState
          title="Không thể tải tùy chọn email"
          message={
            error instanceof ApiError
              ? getErrorMessage(error.code, error.message)
              : getErrorMessage("INTERNAL_ERROR")
          }
          onRetry={() => void refetch()}
        />
      ) : (
        <div className="divide-y divide-border-subtle">
          {EMAIL_PREF_ITEMS.map((item) => {
            const checked = data[item.key];
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-small font-medium text-text">
                    {item.title}
                  </p>
                  <p className="text-caption text-text-secondary">
                    {item.description}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  aria-label={item.title}
                  disabled={updateMutation.isPending}
                  onClick={() => handleToggle(item.key)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 disabled:opacity-60",
                    checked ? "bg-primary-600" : "bg-border-strong"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none inline-block size-5 rounded-full bg-surface shadow-xs transition-transform",
                      checked ? "translate-x-5" : "translate-x-0"
                    )}
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <p className="rounded-lg bg-surface-subtle px-3.5 py-2.5 text-caption text-text-secondary">
        Lưu ý: Các email bắt buộc về bảo mật (mã OTP, đặt lại mật khẩu, cảnh báo
        hoặc khóa tài khoản) và email hướng dẫn thanh toán khi thắng phiên luôn
        được gửi để đảm bảo giao dịch.
      </p>
    </Card>
  );
}
