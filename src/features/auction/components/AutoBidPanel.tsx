"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ShieldCheck, Zap } from "lucide-react";
import { ApiError } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatDateTime, formatMoney } from "@/lib/format";
import {
  AUTO_BID_STATUS_META,
  AuctionStatus,
  AutoBidStatus,
} from "@/types/enums";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { MoneyInput } from "@/components/ui/MoneyInput";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import { AlertCircleIcon } from "@/components/icons";
import {
  useCancelAutoBid,
  useMyAutoBid,
  useUpsertAutoBid,
} from "../hooks";

export interface AutoBidPanelProps {
  auctionId: number;
  minNextBid: number;
  currentPrice: number;
  bidIncrement: number;
  viewerIsLeading: boolean;
  viewerIsSeller: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  auctionStatus: AuctionStatus;
  disabled?: boolean;
  loginRedirectHref: string;
}

export function AutoBidPanel({
  auctionId,
  minNextBid,
  currentPrice,
  bidIncrement,
  viewerIsLeading,
  viewerIsSeller,
  isAuthenticated,
  isAdmin,
  auctionStatus,
  disabled = false,
  loginRedirectHref,
}: AutoBidPanelProps) {
  const toast = useToast();
  const canUseAutoBid =
    isAuthenticated &&
    !isAdmin &&
    !viewerIsSeller &&
    auctionStatus === AuctionStatus.ACTIVE;

  const autoBidQuery = useMyAutoBid(auctionId, canUseAutoBid);
  const upsertMutation = useUpsertAutoBid(auctionId);
  const cancelMutation = useCancelAutoBid(auctionId);

  const minAllowed = viewerIsLeading ? currentPrice : minNextBid;
  const defaultSuggested = minAllowed + bidIncrement;
  const currentAutoBid = autoBidQuery.data ?? null;

  const [maxAmount, setMaxAmount] = useState<number>(defaultSuggested);
  const [syncedKey, setSyncedKey] = useState<string>(
    `${currentAutoBid?.id ?? "none"}:${currentAutoBid?.maxAmount ?? 0}:${minAllowed}`
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsEmailVerify, setNeedsEmailVerify] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [lastAutoFlash, setLastAutoFlash] = useState(false);

  // Theo dõi mốc lastAutoBidAmount / lastAutoBidAt sau lần tải đầu tiên (không bắn toast lúc mới mở trang)
  const initializedRef = useRef(false);
  const prevAutoBidStampRef = useRef<string | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  const lastAutoBidAmount = currentAutoBid?.lastAutoBidAmount ?? null;
  const lastAutoBidAt = currentAutoBid?.lastAutoBidAt ?? null;
  const currentStamp =
    lastAutoBidAmount != null
      ? `${lastAutoBidAmount}:${lastAutoBidAt ?? ""}`
      : null;

  useEffect(() => {
    if (autoBidQuery.isLoading || !autoBidQuery.isFetched) return;

    if (!initializedRef.current) {
      initializedRef.current = true;
      prevAutoBidStampRef.current = currentStamp;
      return;
    }

    if (
      currentStamp &&
      currentStamp !== prevAutoBidStampRef.current &&
      lastAutoBidAmount != null
    ) {
      prevAutoBidStampRef.current = currentStamp;
      toast.info(
        `Đặt giá tự động vừa nâng giá thay bạn lên ${formatMoney(lastAutoBidAmount)}.`
      );
      setLastAutoFlash(true);
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
      flashTimerRef.current = window.setTimeout(() => {
        setLastAutoFlash(false);
      }, 1500);
    } else if (!currentStamp) {
      prevAutoBidStampRef.current = null;
    }
  }, [
    autoBidQuery.isLoading,
    autoBidQuery.isFetched,
    currentStamp,
    lastAutoBidAmount,
    toast,
  ]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const nextSyncKey = `${currentAutoBid?.id ?? "none"}:${currentAutoBid?.maxAmount ?? 0}:${minAllowed}`;
  if (nextSyncKey !== syncedKey) {
    setSyncedKey(nextSyncKey);
    if (
      currentAutoBid &&
      currentAutoBid.status === AutoBidStatus.ACTIVE &&
      currentAutoBid.maxAmount >= minAllowed
    ) {
      setMaxAmount(currentAutoBid.maxAmount);
    } else if (maxAmount < minAllowed) {
      setMaxAmount(minAllowed + bidIncrement);
    }
  }

  if (viewerIsSeller || isAdmin || auctionStatus !== AuctionStatus.ACTIVE) {
    return null;
  }

  if (!isAuthenticated) {
    return (
      <div className="space-y-2 border-t border-border-subtle pt-4">
        <div className="flex items-center gap-2 text-small font-semibold text-text">
          <Zap className="size-4 text-primary-600 shrink-0" aria-hidden="true" />
          <span>Đặt giá tự động (Auto-Bid)</span>
        </div>
        <p className="text-caption text-text-secondary">
          <Link
            href={loginRedirectHref}
            className="font-semibold text-primary-600 hover:underline"
          >
            Đăng nhập
          </Link>{" "}
          để thiết lập giá trần bí mật và để hệ thống tự động nâng giá giúp bạn.
        </p>
      </div>
    );
  }

  const isActive = currentAutoBid?.status === AutoBidStatus.ACTIVE;
  const isAutoLeading = Boolean(currentAutoBid?.leading ?? viewerIsLeading);
  const isSubmitting = upsertMutation.isPending || cancelMutation.isPending;
  const formDisabled = disabled || isSubmitting;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (formDisabled) return;
    setErrorMsg(null);
    setNeedsEmailVerify(false);

    if (!maxAmount || !Number.isInteger(maxAmount) || maxAmount < minAllowed) {
      setErrorMsg(
        `Giá trần tự động tối thiểu là ${formatMoney(minAllowed)}.`
      );
      return;
    }

    upsertMutation.mutate(maxAmount, {
      onSuccess: (saved) => {
        if (saved.lastAutoBidAmount != null) {
          prevAutoBidStampRef.current = `${saved.lastAutoBidAmount}:${saved.lastAutoBidAt ?? ""}`;
        }
        toast.success(
          `Đã thiết lập giá trần tự động ${formatMoney(saved.maxAmount)}.`
        );
      },
      onError: (err) => {
        if (err instanceof ApiError) {
          if (err.code === "EMAIL_NOT_VERIFIED") {
            setNeedsEmailVerify(true);
            setErrorMsg(
              "Vui lòng xác minh email trước khi thiết lập đặt giá tự động."
            );
            return;
          }
          setErrorMsg(err.message);
          return;
        }
        setErrorMsg("Không thể lưu thiết lập đặt giá tự động. Vui lòng thử lại.");
      },
    });
  };

  const handleConfirmCancel = () => {
    cancelMutation.mutate(undefined, {
      onSuccess: () => {
        toast.success("Đã hủy đặt giá tự động cho phiên này.");
        setCancelOpen(false);
      },
      onError: (err) => {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Không thể hủy đặt giá tự động."
        );
      },
    });
  };

  return (
    <div className="space-y-3 border-t border-border-subtle pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-small font-semibold text-text">
          <Zap className="size-4 text-primary-600 shrink-0" aria-hidden="true" />
          <span>Đặt giá tự động</span>
        </div>
        {currentAutoBid && (
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge
              label={AUTO_BID_STATUS_META[currentAutoBid.status].label}
              tone={AUTO_BID_STATUS_META[currentAutoBid.status].tone}
            />
            {isActive && (
              <StatusBadge
                label={isAutoLeading ? "Đang dẫn đầu" : "Đang chờ"}
                tone={isAutoLeading ? "success" : "info"}
              />
            )}
          </div>
        )}
      </div>

      {autoBidQuery.isLoading ? (
        <Skeleton className="h-16 w-full rounded-lg" />
      ) : (
        <>
          {currentAutoBid && (
            <div className="flex items-start gap-2.5 rounded-lg border border-border-brand bg-surface-subtle p-3 text-caption">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-primary-600"
                aria-hidden="true"
              />
              <div className="space-y-1 min-w-0 flex-1">
                <p className="text-text-secondary">
                  Giá trần bí mật hiện tại:{" "}
                  <strong className="text-text tabular">
                    {formatMoney(currentAutoBid.maxAmount)}
                  </strong>
                </p>
                {lastAutoBidAmount != null && (
                  <p
                    className={cn(
                      "rounded px-1.5 py-0.5 -mx-1.5 text-text-secondary transition-all duration-300 tabular",
                      lastAutoFlash &&
                        "bg-primary-50 text-primary-700 ring-2 ring-primary-300 animate-pulse"
                    )}
                  >
                    Lượt tự động gần nhất:{" "}
                    <strong className="text-text">
                      {formatMoney(lastAutoBidAmount)}
                    </strong>
                    {lastAutoBidAt
                      ? ` (${formatDateTime(lastAutoBidAt, "HH:mm:ss")})`
                      : ""}
                  </p>
                )}
                {currentAutoBid.status === AutoBidStatus.OUTBID && (
                  <p className="text-warning-strong">
                    Giá hiện tại đã vượt mức trần của bạn. Hãy nâng mức trần mới
                    nếu muốn tiếp tục tự động đặt giá.
                  </p>
                )}
              </div>
            </div>
          )}

          {needsEmailVerify && errorMsg && (
            <div
              role="alert"
              className="flex flex-col gap-2 rounded-lg border border-warning-border bg-warning-bg p-3 text-small text-warning-strong"
            >
              <div className="flex items-start gap-2">
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <Link
                href={`/verify-email?redirect=${encodeURIComponent(`/auctions/${auctionId}`)}`}
                className="inline-flex h-8 w-fit items-center rounded-md border border-warning-border bg-surface px-3 text-caption font-semibold text-warning-strong hover:bg-surface-subtle transition-colors"
              >
                Xác minh email ngay
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <MoneyInput
              label={`Giá trần tối đa (tối thiểu ${formatMoney(minAllowed)})`}
              value={maxAmount}
              onChange={(val) => {
                setMaxAmount(val);
                if (errorMsg) setErrorMsg(null);
                if (needsEmailVerify) setNeedsEmailVerify(false);
              }}
              disabled={formDisabled}
              error={needsEmailVerify ? undefined : errorMsg ?? undefined}
            />

            <p className="text-caption text-text-tertiary">
              Hệ thống giữ bí mật giá trần và chỉ tự động nâng theo bước giá tối
              thiểu để bạn dẫn đầu.
            </p>

            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                variant="secondary"
                size="md"
                loading={upsertMutation.isPending}
                disabled={formDisabled}
                leftIcon={<Zap className="size-4" aria-hidden="true" />}
                className="flex-1"
              >
                {isActive ? "Cập nhật tự động" : "Đặt giá tự động"}
              </Button>

              {isActive && (
                <Button
                  type="button"
                  variant="danger-soft"
                  size="md"
                  disabled={formDisabled}
                  onClick={() => setCancelOpen(true)}
                >
                  Hủy tự động
                </Button>
              )}
            </div>
          </form>
        </>
      )}

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleConfirmCancel}
        title="Hủy đặt giá tự động"
        description="Hủy đặt giá tự động chỉ dừng hệ thống tự nâng giá tiếp theo, không thu hồi các lượt đặt giá đã được ghi nhận trước đó."
        confirmLabel="Xác nhận hủy"
        cancelLabel="Giữ lại"
        confirmVariant="danger-soft"
        tone="warning"
        loading={cancelMutation.isPending}
      />
    </div>
  );
}
