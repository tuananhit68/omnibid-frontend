"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DateTimeInput } from "@/components/ui/DateTimeInput";
import { Modal } from "@/components/ui/Modal";
import { MoneyInput } from "@/components/ui/MoneyInput";
import { useToast } from "@/components/ui/Toast";
import type { RelistAuctionRequest } from "@/lib/api/contract";
import { ApiError } from "@/lib/api/types";
import { getErrorMessage } from "@/lib/errors";
import { formatDisplayCode, formatMoney } from "@/lib/format";
import { useRelistAuction } from "../relist-api";

export interface RelistAuctionSource {
  id: number;
  title: string;
  startPrice: number;
  bidIncrement?: number;
  reservePrice?: number | null;
}

export interface RelistAuctionModalProps {
  open: boolean;
  onClose: () => void;
  sourceAuction: RelistAuctionSource | null;
}

export function RelistAuctionModal({
  open,
  onClose,
  sourceAuction,
}: RelistAuctionModalProps) {
  const router = useRouter();
  const toast = useToast();
  const relistMutation = useRelistAuction();

  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [startingPrice, setStartingPrice] = useState<number | undefined>(
    undefined
  );
  const [bidIncrement, setBidIncrement] = useState<number | undefined>(
    undefined
  );
  const [reservePrice, setReservePrice] = useState<number | undefined>(
    undefined
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resetForm = () => {
    setStartTime("");
    setEndTime("");
    setStartingPrice(undefined);
    setBidIncrement(undefined);
    setReservePrice(undefined);
    setErrorMsg(null);
  };

  const handleClose = () => {
    if (relistMutation.isPending) return;
    resetForm();
    onClose();
  };

  if (!sourceAuction) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if ((startTime && !endTime) || (!startTime && endTime)) {
      setErrorMsg(
        "Vui lòng nhập đầy đủ cả thời gian bắt đầu và kết thúc, hoặc để trống cả hai để dùng lịch mặc định."
      );
      return;
    }

    if (startTime && endTime) {
      const startMs = Date.parse(startTime);
      const endMs = Date.parse(endTime);
      if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
        setErrorMsg("Thời gian kết thúc phải lớn hơn thời gian bắt đầu.");
        return;
      }
    }

    const effectiveStartPrice = startingPrice ?? sourceAuction.startPrice;
    if (startingPrice !== undefined && startingPrice <= 0) {
      setErrorMsg("Giá khởi điểm phải lớn hơn 0.");
      return;
    }
    if (bidIncrement !== undefined && bidIncrement <= 0) {
      setErrorMsg("Bước giá phải lớn hơn 0.");
      return;
    }
    if (reservePrice !== undefined && reservePrice < effectiveStartPrice) {
      setErrorMsg("Giá sàn không được thấp hơn giá khởi điểm.");
      return;
    }

    const payload: RelistAuctionRequest = {};
    if (startTime) payload.startTime = startTime;
    if (endTime) payload.endTime = endTime;
    if (startingPrice !== undefined) payload.startingPrice = startingPrice;
    if (bidIncrement !== undefined) payload.bidIncrement = bidIncrement;
    if (reservePrice !== undefined) payload.reservePrice = reservePrice;

    relistMutation.mutate(
      { auctionId: sourceAuction.id, payload },
      {
        onSuccess: (created) => {
          toast.success(
            `Đã tạo phiên mới ${formatDisplayCode("AUC", created.id)} từ ${formatDisplayCode("AUC", sourceAuction.id)}.`,
            "Đăng lại phiên thành công"
          );
          resetForm();
          onClose();
          router.push(`/me/auctions/${created.id}`);
        },
        onError: (err) => {
          const message =
            err instanceof ApiError
              ? getErrorMessage(err.code, err.message)
              : getErrorMessage("INTERNAL_ERROR");
          setErrorMsg(message);
        },
      }
    );
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Đăng lại nhanh phiên đấu giá"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-lg bg-surface-subtle p-3.5 text-small space-y-1">
          <p className="font-semibold text-text line-clamp-1">
            {sourceAuction.title}
          </p>
          <p className="text-caption text-text-secondary tabular">
            Nguồn: {formatDisplayCode("AUC", sourceAuction.id)} · Giá khởi điểm cũ:{" "}
            <strong className="text-text">
              {formatMoney(sourceAuction.startPrice)}
            </strong>
            {sourceAuction.bidIncrement
              ? ` · Bước giá: ${formatMoney(sourceAuction.bidIncrement)}`
              : ""}
            {sourceAuction.reservePrice
              ? ` · Giá sàn: ${formatMoney(sourceAuction.reservePrice)}`
              : ""}
          </p>
          <p className="text-caption text-text-tertiary">
            Để trống các trường bên dưới để kế thừa thông số từ phiên cũ và tự động lên lịch mới.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <DateTimeInput
            label="Thời gian bắt đầu mới (tùy chọn)"
            value={startTime}
            onChange={setStartTime}
            helperText="Giờ Việt Nam (GMT+7)"
          />
          <DateTimeInput
            label="Thời gian kết thúc mới (tùy chọn)"
            value={endTime}
            onChange={setEndTime}
            helperText="Phải lớn hơn thời gian bắt đầu"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MoneyInput
            label="Giá khởi điểm mới"
            value={startingPrice}
            onChange={(v) => setStartingPrice(v > 0 ? v : undefined)}
            placeholder={String(sourceAuction.startPrice)}
            hint="Bỏ trống để giữ giá cũ"
          />
          <MoneyInput
            label="Bước giá mới"
            value={bidIncrement}
            onChange={(v) => setBidIncrement(v > 0 ? v : undefined)}
            placeholder={
              sourceAuction.bidIncrement
                ? String(sourceAuction.bidIncrement)
                : "Kế thừa"
            }
            hint="Bỏ trống để giữ cũ"
          />
          <MoneyInput
            label="Giá sàn mới"
            value={reservePrice}
            onChange={(v) => setReservePrice(v > 0 ? v : undefined)}
            placeholder={
              sourceAuction.reservePrice
                ? String(sourceAuction.reservePrice)
                : "Không đặt"
            }
            hint="Bỏ trống để giữ cũ"
          />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-small text-danger-strong"
          >
            <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={handleClose}
            disabled={relistMutation.isPending}
          >
            Hủy
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={relistMutation.isPending}
            leftIcon={<RotateCcw className="size-4" aria-hidden="true" />}
          >
            Đăng lại phiên
          </Button>
        </div>
      </form>
    </Modal>
  );
}
