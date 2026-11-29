"use client";

import Link from "next/link";
import { getButtonClassName } from "@/components/ui/Button";
import { SafeImage } from "@/components/ui/SafeImage";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDisplayCode, formatMoney } from "@/lib/format";
import { BidPosition, OrderStatus, deriveBidPosition } from "@/types/enums";
import type { MyBidItem } from "../types";

export function MyBidProductSummary({ row }: { row: MyBidItem }) {
  return (
    <div className="flex items-center gap-3 min-w-0 max-w-52">
      <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-surface-subtle border border-border-brand">
        <SafeImage
          src={row.primaryImageUrl}
          alt={row.title}
          fill
          sizes="48px"
          iconClassName="size-4"
        />
      </div>
      <div className="min-w-0">
        <p className="text-caption text-text-tertiary tabular">
          {formatDisplayCode("AUC", row.auctionId)}
        </p>
        <Link
          href={`/auctions/${row.auctionId}`}
          title={row.title}
          className="block truncate text-small font-semibold text-text hover:text-primary-600"
        >
          {row.title}
        </Link>
      </div>
    </div>
  );
}

export function MyBidCurrentPrice({ row }: { row: MyBidItem }) {
  return (
    <span className="font-bold text-primary-700 tabular">
      {formatMoney(row.currentPrice)}
    </span>
  );
}

export function MyBidPositionCell({ row }: { row: MyBidItem }) {
  const position = deriveBidPosition(row);
  return <StatusBadge statusType="bidPosition" value={position} />;
}

export function MyBidActionLink({
  row,
  orderStatus,
  touchSize = "sm",
}: {
  row: MyBidItem;
  orderStatus?: OrderStatus;
  touchSize?: "sm" | "md";
}) {
  const position = deriveBidPosition(row);

  if (position === BidPosition.WON && row.orderId) {
    const needsPayment = orderStatus === OrderStatus.PENDING_PAYMENT;
    return (
      <Link
        href={`/orders/${row.orderId}`}
        className={getButtonClassName({
          variant: needsPayment ? "primary" : "outline",
          size: touchSize,
        })}
      >
        {needsPayment ? "Thanh toán" : "Xem đơn"}
      </Link>
    );
  }

  if (position === BidPosition.OUTBID) {
    return (
      <Link
        href={`/auctions/${row.auctionId}`}
        className={getButtonClassName({ variant: "primary", size: touchSize })}
      >
        Đặt lại giá
      </Link>
    );
  }

  return (
    <Link
      href={`/auctions/${row.auctionId}`}
      className={getButtonClassName({ variant: "outline", size: touchSize })}
    >
      Xem phiên
    </Link>
  );
}
