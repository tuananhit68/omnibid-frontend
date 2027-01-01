"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { ApiError } from "@/lib/api/types";
import { markAutoOutbidNotice } from "@/lib/auction-notice";
import { formatMoney } from "@/lib/format";
import { MoneyInput } from "@/components/ui/MoneyInput";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { AlertCircleIcon } from "@/components/icons";
import { usePlaceBid } from "../hooks";

export interface BidFormProps {
  auctionId: number;
  minNextBid: number;
  bidIncrement: number;
  disabled?: boolean;
  resetSignal?: number;
}

export function BidForm({
  auctionId,
  minNextBid,
  bidIncrement,
  disabled = false,
  resetSignal = 0,
}: BidFormProps) {
  const toast = useToast();
  const placeBidMutation = usePlaceBid();
  const [amount, setAmount] = useState<number>(minNextBid);
  const [syncedMinNextBid, setSyncedMinNextBid] = useState<number>(minNextBid);
  const [syncedResetSignal, setSyncedResetSignal] = useState<number>(resetSignal);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [autoOutbidMsg, setAutoOutbidMsg] = useState<string | null>(null);
  const [needsEmailVerify, setNeedsEmailVerify] = useState(false);

  if (minNextBid !== syncedMinNextBid) {
    setSyncedMinNextBid(minNextBid);
    if (amount < minNextBid) {
      setAmount(minNextBid);
    }
  }

  if (resetSignal !== syncedResetSignal) {
    setSyncedResetSignal(resetSignal);
    if (errorMsg) {
      setErrorMsg(null);
      setNeedsEmailVerify(false);
    }
  }

  const isDisabled = disabled || placeBidMutation.isPending;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isDisabled) return;
    setErrorMsg(null);
    setAutoOutbidMsg(null);
    setNeedsEmailVerify(false);

    if (!amount || !Number.isInteger(amount) || amount < minNextBid) {
      setErrorMsg(`Mức giá tối thiểu là ${formatMoney(minNextBid)}.`);
      return;
    }

    placeBidMutation.mutate(
      { auctionId, amount },
      {
        onSuccess: (res) => {
          const submitted = res.submittedAmount ?? res.amount;
          const isAutoOutbid =
            res.wasAutoOutbid === true ||
            (res.leading === false && res.currentPrice > submitted);

          setAmount(res.minNextBid);
          setSyncedMinNextBid(res.minNextBid);

          if (isAutoOutbid) {
            markAutoOutbidNotice(auctionId);
            const warningText = `Bạn đã đặt ${formatMoney(submitted)}, nhưng đã bị một lượt đặt giá tự động vượt ngay lên ${formatMoney(res.currentPrice)}.`;
            setAutoOutbidMsg(warningText);
            toast.warning(warningText);
            return;
          }

          setAutoOutbidMsg(null);
          toast.success(
            `Bạn đang dẫn đầu với ${formatMoney(res.currentPrice)}.`
          );
        },
        onError: (err) => {
          if (err instanceof ApiError) {
            if (err.code === "EMAIL_NOT_VERIFIED") {
              setNeedsEmailVerify(true);
              setErrorMsg(
                "Vui lòng xác minh email trước khi đặt giá cho phiên đấu giá này."
              );
              return;
            }
            if (
              err.code === "BID_TOO_LOW" &&
              typeof err.details?.minNextBid === "number"
            ) {
              const nextMin = err.details.minNextBid;
              setAmount(nextMin);
              setSyncedMinNextBid(nextMin);
              setErrorMsg(
                `Vừa có người đặt cao hơn, mức tối thiểu mới là ${formatMoney(nextMin)}.`
              );
              return;
            }
            setErrorMsg(err.message);
            return;
          }
          setErrorMsg("Không thể đặt giá. Vui lòng thử lại.");
        },
      }
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-2.5 border-t border-border-subtle pt-3"
      noValidate
    >
      {autoOutbidMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-warning-border bg-warning-bg p-3 text-small text-warning-strong"
        >
          <AlertTriangle className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
          <span>{autoOutbidMsg}</span>
        </div>
      )}

      {needsEmailVerify && errorMsg && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-lg border border-warning-border bg-warning-bg p-3 text-small text-warning-strong"
        >
          <div className="flex items-start gap-2">
            <AlertCircleIcon className="mt-0.5 size-4.5 shrink-0" />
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

      <MoneyInput
        label={`Tối thiểu ${formatMoney(minNextBid)}`}
        value={amount}
        onChange={(val) => {
          setAmount(val);
          if (errorMsg) setErrorMsg(null);
          if (autoOutbidMsg) setAutoOutbidMsg(null);
          if (needsEmailVerify) setNeedsEmailVerify(false);
        }}
        disabled={isDisabled}
        error={needsEmailVerify ? undefined : errorMsg ?? undefined}
      />

      <div className="flex flex-wrap gap-2">
        {[0, 1, 2].map((mult) => {
          const suggested = minNextBid + mult * bidIncrement;
          return (
            <button
              key={mult}
              type="button"
              disabled={isDisabled}
              onClick={() => {
                setAmount(suggested);
                if (errorMsg) setErrorMsg(null);
                if (autoOutbidMsg) setAutoOutbidMsg(null);
              }}
              className="min-h-11 md:min-h-9 rounded-md border border-border-brand bg-surface-subtle px-3 py-1.5 text-caption font-medium text-text transition-colors hover:border-primary-600 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 tabular disabled:opacity-50"
            >
              {formatMoney(suggested)}
            </button>
          );
        })}
      </div>

      <Button
        type="submit"
        variant="money"
        size="xl"
        loading={placeBidMutation.isPending}
        disabled={isDisabled}
        className="w-full"
      >
        Đặt giá
      </Button>

      <p className="text-caption text-text-tertiary text-center">
        Lượt đặt giá đã ghi nhận không thể rút.
      </p>
    </form>
  );
}
