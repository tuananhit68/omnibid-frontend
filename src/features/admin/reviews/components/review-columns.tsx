"use client";

import Link from "next/link";
import { ArrowRight, EyeOff, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Column } from "@/components/ui/DataTable";
import type { AdminReviewItem } from "@/lib/api/contract";
import { formatDateTime, formatDisplayCode } from "@/lib/format";
import { ReviewRole } from "@/types/enums";
import type { AdminReviewActionTarget } from "./AdminReviewActionModal";

const COMMENT_TRUNCATE_LEN = 110;

export function buildAdminReviewColumns(params: {
  expandedIds: Set<number>;
  onToggleExpand: (id: number) => void;
  onAction: (target: AdminReviewActionTarget) => void;
}): Column<AdminReviewItem>[] {
  const { expandedIds, onToggleExpand, onAction } = params;

  return [
    {
      key: "order",
      header: "Đơn hàng",
      render: (row) => (
        <div className="space-y-0.5 tabular whitespace-nowrap">
          <Link
            href={`/admin/orders/${row.orderId}`}
            className="font-semibold text-text-link hover:underline"
          >
            {formatDisplayCode("ORD", row.orderId)}
          </Link>
          <p className="text-caption text-text-tertiary">#{row.id}</p>
        </div>
      ),
    },
    {
      key: "parties",
      header: "Người đánh giá → Được đánh giá",
      render: (row) => (
        <div className="min-w-48 space-y-1">
          <div className="flex flex-wrap items-center gap-1 text-small">
            <span className="font-medium text-text">
              {row.reviewerName || formatDisplayCode("USR", row.reviewerId)}
            </span>
            <ArrowRight
              className="size-3.5 text-text-tertiary shrink-0"
              aria-hidden="true"
            />
            <span className="font-medium text-text">
              {row.revieweeName || formatDisplayCode("USR", row.revieweeId)}
            </span>
          </div>
          <span className="inline-flex rounded-sm bg-surface-muted px-1.5 py-0.5 text-caption font-medium text-text-secondary">
            {row.reviewRole === ReviewRole.BUYER_TO_SELLER
              ? "Mua → Bán"
              : "Bán → Mua"}
          </span>
        </div>
      ),
    },
    {
      key: "rating",
      header: "Sao",
      render: (row) => (
        <span className="inline-flex items-center gap-1 font-semibold text-text tabular whitespace-nowrap">
          <Star
            className="size-3.5 text-warning fill-warning"
            aria-hidden="true"
          />
          <span>{row.rating}/5</span>
        </span>
      ),
    },
    {
      key: "comment",
      header: "Nội dung",
      render: (row) => {
        if (!row.comment) {
          return (
            <span className="text-caption italic text-text-tertiary">
              Không có nhận xét
            </span>
          );
        }
        const isLong = row.comment.length > COMMENT_TRUNCATE_LEN;
        const expanded = expandedIds.has(row.id);
        const displayText =
          isLong && !expanded
            ? `${row.comment.slice(0, COMMENT_TRUNCATE_LEN)}…`
            : row.comment;

        return (
          <div className="max-w-72 space-y-1">
            <p className="text-small text-text-secondary whitespace-pre-line break-words">
              {displayText}
            </p>
            {isLong && (
              <button
                type="button"
                onClick={() => onToggleExpand(row.id)}
                className="text-caption font-medium text-text-link hover:underline"
              >
                {expanded ? "Thu gọn" : "Xem đầy đủ"}
              </button>
            )}
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Trạng thái",
      render: (row) => (
        <div className="max-w-48 space-y-1">
          <span
            className={
              row.isHidden
                ? "inline-flex items-center gap-1 rounded-full border border-danger-border bg-danger-bg px-2.5 py-0.5 text-caption font-medium text-danger-strong whitespace-nowrap"
                : "inline-flex items-center rounded-full border border-success-border bg-success-bg px-2.5 py-0.5 text-caption font-medium text-success-strong whitespace-nowrap"
            }
          >
            {row.isHidden && <EyeOff className="size-3" aria-hidden="true" />}
            <span>{row.isHidden ? "Đã ẩn" : "Hiển thị"}</span>
          </span>
          {row.isHidden && row.hiddenReason && (
            <p
              title={row.hiddenReason}
              className="line-clamp-2 text-caption text-text-secondary"
            >
              {row.hiddenReason}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "createdAt",
      header: "Thời gian",
      render: (row) => (
        <div className="space-y-0.5 text-caption text-text-secondary tabular whitespace-nowrap">
          <p>{formatDateTime(row.createdAt)}</p>
          {row.editedAt && (
            <p className="text-text-tertiary">
              Đã sửa {formatDateTime(row.editedAt)}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Hành động",
      align: "right",
      render: (row) => (
        <div className="flex justify-end whitespace-nowrap">
          {row.isHidden ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                onAction({
                  id: row.id,
                  orderId: row.orderId,
                  rating: row.rating,
                  reviewerName: row.reviewerName,
                  mode: "restore",
                })
              }
            >
              Khôi phục
            </Button>
          ) : (
            <Button
              type="button"
              variant="danger-soft"
              size="sm"
              onClick={() =>
                onAction({
                  id: row.id,
                  orderId: row.orderId,
                  rating: row.rating,
                  reviewerName: row.reviewerName,
                  mode: "hide",
                })
              }
            >
              Ẩn
            </Button>
          )}
        </div>
      ),
    },
  ];
}
