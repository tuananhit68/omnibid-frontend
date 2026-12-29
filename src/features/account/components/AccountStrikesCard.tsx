"use client";

import Link from "next/link";
import { AlertTriangle, Ban } from "lucide-react";
import { formatDateTime, formatDisplayCode } from "@/lib/format";
import {
  STRIKE_REASON_LABEL,
  StrikeReason,
  UserRole,
  UserStatus,
} from "@/types/enums";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useMyStrikes } from "../hooks";
import type { UserProfile } from "../types";

export interface AccountStrikesCardProps {
  profile: UserProfile;
}

function getStrikeReasonText(reason: string): string {
  return (
    STRIKE_REASON_LABEL[reason as StrikeReason] ?? reason
  );
}

export function AccountStrikesCard({ profile }: AccountStrikesCardProps) {
  const isRegularUser = profile.role === UserRole.USER;
  const { data } = useMyStrikes(isRegularUser);

  if (!isRegularUser) return null;

  const warningCount = data?.warningCount ?? profile.warningCount ?? 0;
  const maxWarnings =
    data?.maxWarningsBeforeBan ?? profile.maxWarningsBeforeBan ?? 3;
  const strikes = data?.strikes ?? [];
  const isBanned = profile.status === UserStatus.BANNED;
  const banReason = data?.banReason ?? profile.banReason;

  if (warningCount <= 0 && strikes.length === 0 && !isBanned) {
    return null;
  }

  return (
    <div className="space-y-4">
      {isBanned ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-danger-border bg-danger-bg p-4 text-small text-danger"
        >
          <Ban className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Tài khoản của bạn đã bị khóa</p>
            <p>
              {banReason ||
                "Tài khoản đã bị khóa do vi phạm chính sách đấu giá. Vui lòng liên hệ quản trị viên để được hỗ trợ."}
            </p>
          </div>
        </div>
      ) : warningCount > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-warning-border bg-warning-bg p-4 text-small text-warning-strong"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">
              Cảnh báo vi phạm ({warningCount}/{maxWarnings})
            </p>
            <p>
              Bạn có{" "}
              <span className="font-semibold tabular">
                {warningCount}/{maxWarnings}
              </span>{" "}
              cảnh báo do không thanh toán hoặc hủy đơn đấu giá. Đạt{" "}
              <span className="font-semibold tabular">
                {maxWarnings}/{maxWarnings}
              </span>{" "}
              cảnh báo tài khoản sẽ bị khóa.
            </p>
          </div>
        </div>
      ) : null}

      {strikes.length > 0 && (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-h3 text-text">Lịch sử cảnh báo vi phạm</h2>
              <p className="text-small text-text-secondary">
                Danh sách các lần ghi nhận cảnh báo trên tài khoản của bạn.
              </p>
            </div>
            <StatusBadge
              label={`${warningCount}/${maxWarnings} đang hiệu lực`}
              tone={
                warningCount >= maxWarnings
                  ? "danger"
                  : warningCount > 0
                    ? "warning"
                    : "neutral"
              }
            />
          </div>

          <div className="divide-y divide-border-subtle">
            {strikes.map((strike) => {
              const isRevoked = Boolean(strike.revokedAt);
              return (
                <div
                  key={strike.id}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-small font-semibold text-text">
                        {getStrikeReasonText(strike.reasonCode)}
                      </span>
                      <StatusBadge
                        label={isRevoked ? "Đã thu hồi" : "Đang hiệu lực"}
                        tone={isRevoked ? "neutral" : "warning"}
                      />
                    </div>
                    {strike.reasonDetail && (
                      <p className="text-small text-text-secondary">
                        {strike.reasonDetail}
                      </p>
                    )}
                    {isRevoked && strike.revokeReason && (
                      <p className="text-caption text-text-tertiary">
                        Lý do thu hồi: {strike.revokeReason}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-caption text-text-tertiary tabular">
                      <span>{formatDateTime(strike.createdAt)}</span>
                      {strike.orderId && (
                        <Link
                          href={`/orders/${strike.orderId}`}
                          className="font-medium text-primary-600 hover:underline"
                        >
                          Đơn {formatDisplayCode("ORD", strike.orderId)}
                        </Link>
                      )}
                      {strike.auctionId && (
                        <Link
                          href={`/auctions/${strike.auctionId}`}
                          className="font-medium text-primary-600 hover:underline"
                        >
                          Phiên {formatDisplayCode("AUC", strike.auctionId)}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
