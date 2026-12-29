"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Ban, Plus, RotateCcw } from "lucide-react";
import { isApiError } from "@/lib/api/types";
import { formatDateTime, formatDisplayCode } from "@/lib/format";
import {
  STRIKE_REASON_LABEL,
  StrikeReason,
  USER_ROLE_LABEL,
  UserRole,
  UserStatus,
} from "@/types/enums";
import { Avatar } from "@/components/ui/Avatar";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { useSession } from "@/lib/auth/session";
import {
  useAddAdminUserStrike,
  useAdminUsers,
  useAdminUserStrikes,
  useBanAdminUser,
  useRevokeAdminUserStrike,
  useUnbanAdminUser,
} from "../hooks";

export interface AdminUserDetailClientProps {
  userId: number;
}

function getStrikeReasonLabel(reason: string): string {
  return STRIKE_REASON_LABEL[reason as StrikeReason] ?? reason;
}

export function AdminUserDetailClient({ userId }: AdminUserDetailClientProps) {
  const toast = useToast();
  const { user: currentUser } = useSession();

  const usersQuery = useAdminUsers({ page: 0, size: 100 });
  const strikesQuery = useAdminUserStrikes(userId);
  const addStrikeMutation = useAddAdminUserStrike();
  const revokeStrikeMutation = useRevokeAdminUserStrike();
  const banMutation = useBanAdminUser();
  const unbanMutation = useUnbanAdminUser();

  const [addOpen, setAddOpen] = useState(false);
  const [addReason, setAddReason] = useState("");
  const [addReasonError, setAddReasonError] = useState<string | null>(null);
  const [revokeTargetId, setRevokeTargetId] = useState<number | null>(null);
  const [banOpen, setBanOpen] = useState(false);
  const [unbanOpen, setUnbanOpen] = useState(false);
  const [unbanReason, setUnbanReason] = useState("");
  const [resetWarnings, setResetWarnings] = useState(false);

  const targetUser = usersQuery.data?.content.find((u) => u.id === userId);
  const strikesData = strikesQuery.data;

  if (usersQuery.isLoading || strikesQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (strikesQuery.isError) {
    return (
      <ErrorState
        title="Không thể tải thông tin cảnh báo người dùng"
        message={
          isApiError(strikesQuery.error)
            ? strikesQuery.error.message
            : "Vui lòng thử lại sau."
        }
        onRetry={() => {
          void usersQuery.refetch();
          void strikesQuery.refetch();
        }}
      />
    );
  }

  const warningCount =
    strikesData?.warningCount ?? targetUser?.warningCount ?? 0;
  const maxWarnings =
    strikesData?.maxWarningsBeforeBan ??
    targetUser?.maxWarningsBeforeBan ??
    3;
  const strikes = strikesData?.strikes ?? [];
  const banReason = strikesData?.banReason ?? targetUser?.banReason;
  const isSelf = currentUser?.id === userId;
  const canModerate =
    targetUser && targetUser.role !== UserRole.ADMIN && !isSelf;

  const warningTone =
    warningCount >= maxWarnings
      ? "danger"
      : warningCount > 0
        ? "warning"
        : "neutral";

  const handleSubmitAddStrike = () => {
    const trimmed = addReason.trim();
    if (trimmed.length < 3) {
      setAddReasonError("Vui lòng nhập lý do cảnh báo (tối thiểu 3 ký tự).");
      return;
    }
    setAddReasonError(null);
    addStrikeMutation.mutate(
      { userId, reasonDetail: trimmed },
      {
        onSuccess: () => {
          toast.success("Đã ghi nhận cảnh báo vi phạm.");
          setAddReason("");
          setAddOpen(false);
        },
        onError: (err) => {
          toast.error(
            isApiError(err) ? err.message : "Không thể thêm cảnh báo."
          );
        },
      }
    );
  };

  const handleConfirmUnban = () => {
    unbanMutation.mutate(
      {
        userId,
        reason: unbanReason.trim() || undefined,
        resetWarnings,
      },
      {
        onSuccess: () => {
          toast.success("Đã mở khóa tài khoản người dùng.");
          setUnbanReason("");
          setResetWarnings(false);
          setUnbanOpen(false);
        },
        onError: (err) => {
          toast.error(
            isApiError(err) ? err.message : "Không thể mở khóa tài khoản."
          );
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: "Người dùng", href: "/admin/users" },
          { label: formatDisplayCode("USR", userId) },
        ]}
      />

      {/* Tổng quan người dùng */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar
              src={targetUser?.avatarUrl}
              name={targetUser?.fullName ?? `Người dùng #${userId}`}
              size="lg"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-h2 text-text truncate">
                  {targetUser?.fullName ?? formatDisplayCode("USR", userId)}
                </h1>
                {targetUser && (
                  <StatusBadge statusType="user" value={targetUser.status} />
                )}
                <StatusBadge
                  label={`Cảnh báo ${warningCount}/${maxWarnings}`}
                  tone={warningTone}
                />
              </div>
              <p className="text-small text-text-secondary truncate">
                {targetUser?.email ?? formatDisplayCode("USR", userId)}
                {targetUser
                  ? ` · ${USER_ROLE_LABEL[targetUser.role]} · Tham gia ${formatDateTime(targetUser.createdAt)}`
                  : ""}
              </p>
            </div>
          </div>

          {canModerate && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {targetUser.status === UserStatus.ACTIVE ? (
                <Button
                  variant="danger-soft"
                  size="md"
                  onClick={() => setBanOpen(true)}
                >
                  Khóa tài khoản
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setUnbanOpen(true)}
                >
                  Mở khóa tài khoản
                </Button>
              )}
            </div>
          )}
        </div>

        {banReason && targetUser?.status === UserStatus.BANNED && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-bg p-3 text-small text-danger"
          >
            <Ban className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
            <div>
              <span className="font-semibold">Lý do khóa tài khoản: </span>
              <span>{banReason}</span>
            </div>
          </div>
        )}
      </Card>

      {/* Lịch sử cảnh báo & vi phạm */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div className="space-y-0.5">
            <h2 className="text-h3 text-text">Lịch sử cảnh báo &amp; vi phạm</h2>
            <p className="text-small text-text-secondary">
              Ghi nhận tự động khi bỏ thanh toán / hủy đơn hoặc cảnh báo thủ công
              từ quản trị viên.
            </p>
          </div>

          {canModerate && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="size-4" aria-hidden="true" />}
              onClick={() => {
                setAddReason("");
                setAddReasonError(null);
                setAddOpen(true);
              }}
            >
              Thêm cảnh báo
            </Button>
          )}
        </div>

        {strikes.length === 0 ? (
          <EmptyState
            icon={<AlertTriangle className="size-6" aria-hidden="true" />}
            title="Chưa có cảnh báo vi phạm"
            description="Tài khoản này chưa có lịch sử cảnh báo nào."
          />
        ) : (
          <div className="divide-y divide-border-subtle">
            {strikes.map((strike) => {
              const isRevoked = Boolean(strike.revokedAt);
              return (
                <div
                  key={strike.id}
                  className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-small font-semibold text-text">
                        {getStrikeReasonLabel(strike.reasonCode)}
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
                        {strike.revokedAt
                          ? ` · ${formatDateTime(strike.revokedAt)}`
                          : ""}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 text-caption text-text-tertiary tabular">
                      <span>{formatDateTime(strike.createdAt)}</span>
                      {strike.orderId && (
                        <Link
                          href={`/admin/orders/${strike.orderId}`}
                          className="font-medium text-primary-600 hover:underline"
                        >
                          Đơn {formatDisplayCode("ORD", strike.orderId)}
                        </Link>
                      )}
                      {strike.auctionId && (
                        <Link
                          href={`/admin/auctions/${strike.auctionId}`}
                          className="font-medium text-primary-600 hover:underline"
                        >
                          Phiên {formatDisplayCode("AUC", strike.auctionId)}
                        </Link>
                      )}
                      {strike.createdBy != null && (
                        <span>Bởi: {formatDisplayCode("USR", strike.createdBy)}</span>
                      )}
                    </div>
                  </div>

                  {!isRevoked && canModerate && (
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<RotateCcw className="size-3.5" aria-hidden="true" />}
                      onClick={() => setRevokeTargetId(strike.id)}
                      className="shrink-0 self-start"
                    >
                      Thu hồi
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Modal thêm cảnh báo */}
      <Modal
        open={addOpen}
        onClose={() => {
          if (!addStrikeMutation.isPending) setAddOpen(false);
        }}
        title="Thêm cảnh báo vi phạm"
        maxWidth="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="md"
              onClick={() => setAddOpen(false)}
              disabled={addStrikeMutation.isPending}
            >
              Hủy
            </Button>
            <Button
              variant="danger-soft"
              size="md"
              loading={addStrikeMutation.isPending}
              onClick={handleSubmitAddStrike}
            >
              Xác nhận thêm
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-small text-text-secondary">
            Người dùng hiện có{" "}
            <span className="font-semibold text-text tabular">
              {warningCount}/{maxWarnings}
            </span>{" "}
            cảnh báo. Đạt {maxWarnings}/{maxWarnings} tài khoản có thể tự động bị
            khóa.
          </p>
          <Textarea
            label="Lý do cảnh báo *"
            placeholder="Nhập lý do ghi nhận cảnh báo vi phạm..."
            rows={3}
            value={addReason}
            onChange={(e) => {
              setAddReason(e.target.value);
              if (addReasonError) setAddReasonError(null);
            }}
            error={addReasonError ?? undefined}
          />
        </div>
      </Modal>

      {/* Dialog thu hồi cảnh báo */}
      <ConfirmDialog
        open={revokeTargetId !== null}
        onClose={() => setRevokeTargetId(null)}
        title="Thu hồi cảnh báo vi phạm"
        description="Cảnh báo sẽ chuyển sang trạng thái Đã thu hồi và không còn tính vào số cảnh báo hiệu lực của người dùng."
        confirmLabel="Thu hồi cảnh báo"
        confirmVariant="primary"
        tone="warning"
        reasonMode="required"
        reasonLabel="Lý do thu hồi"
        reasonPlaceholder="Nhập lý do thu hồi cảnh báo..."
        loading={revokeStrikeMutation.isPending}
        onConfirm={(reason) => {
          if (revokeTargetId === null) return;
          revokeStrikeMutation.mutate(
            { userId, strikeId: revokeTargetId, revokeReason: reason },
            {
              onSuccess: () => {
                toast.success("Đã thu hồi cảnh báo vi phạm.");
                setRevokeTargetId(null);
              },
              onError: (err) => {
                toast.error(
                  isApiError(err) ? err.message : "Không thể thu hồi cảnh báo."
                );
              },
            }
          );
        }}
      />

      {/* Dialog khóa tài khoản */}
      <ConfirmDialog
        open={banOpen}
        onClose={() => setBanOpen(false)}
        title="Khóa tài khoản người dùng"
        description="Tài khoản sẽ bị khóa ngay lập tức, mọi phiên đấu giá và đơn chờ thanh toán liên quan sẽ được xử lý theo quy định."
        confirmLabel="Khóa tài khoản"
        confirmVariant="danger-soft"
        tone="danger"
        reasonMode="optional"
        reasonLabel="Lý do khóa"
        reasonPlaceholder="Nhập lý do khóa tài khoản..."
        loading={banMutation.isPending}
        onConfirm={(reason) => {
          banMutation.mutate(
            { userId, reason },
            {
              onSuccess: () => {
                toast.success("Đã khóa tài khoản người dùng.");
                setBanOpen(false);
              },
              onError: (err) => {
                toast.error(
                  isApiError(err) ? err.message : "Không thể khóa tài khoản."
                );
              },
            }
          );
        }}
      />

      {/* Modal mở khóa tài khoản (có tùy chọn resetWarnings) */}
      <Modal
        open={unbanOpen}
        onClose={() => {
          if (!unbanMutation.isPending) setUnbanOpen(false);
        }}
        title="Mở khóa tài khoản"
        maxWidth="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="md"
              onClick={() => setUnbanOpen(false)}
              disabled={unbanMutation.isPending}
            >
              Hủy
            </Button>
            <Button
              variant="primary"
              size="md"
              loading={unbanMutation.isPending}
              onClick={handleConfirmUnban}
            >
              Xác nhận mở khóa
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-small text-text-secondary">
            Người dùng sẽ có thể đăng nhập lại sau khi mở khóa tài khoản.
          </p>
          <Checkbox
            label="Đặt lại bộ đếm cảnh báo về 0"
            checked={resetWarnings}
            onChange={(e) => setResetWarnings(e.target.checked)}
          />
          <Textarea
            label="Lý do mở khóa (tùy chọn)"
            placeholder="Nhập ghi chú mở khóa..."
            rows={3}
            value={unbanReason}
            onChange={(e) => setUnbanReason(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
