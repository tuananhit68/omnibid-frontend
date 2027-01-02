"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { History } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import type { AdminAuditLogItem } from "@/lib/api/contract";
import { isApiError } from "@/lib/api/types";
import { formatDateTime, formatDisplayCode } from "@/lib/format";
import { CsvExportButton } from "../../shared/CsvExportButton";
import { useDebouncedValue } from "../../shared/useDebouncedValue";
import {
  AUDIT_ACTION_OPTIONS,
  AUDIT_TARGET_TYPE_OPTIONS,
  getAuditActionLabel,
  getAuditTargetHref,
  getAuditTargetTypeLabel,
} from "../audit-labels";
import { useAdminAuditLogs } from "../hooks";

const PAGE_SIZE = 20;
const DETAIL_TRUNCATE_LEN = 110;

export function AdminAuditLogsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlAction = searchParams.get("action") ?? "";
  const urlTargetType = searchParams.get("targetType") ?? "";
  const urlTargetId = searchParams.get("targetId") ?? "";
  const urlAdminId = searchParams.get("adminId") ?? "";
  const urlFrom = searchParams.get("from") ?? "";
  const urlTo = searchParams.get("to") ?? "";
  const urlPage = Math.max(0, Number(searchParams.get("page") ?? "0") || 0);

  const [targetIdInput, setTargetIdInput] = useState(urlTargetId);
  const [adminIdInput, setAdminIdInput] = useState(urlAdminId);
  const debouncedTargetId = useDebouncedValue(targetIdInput, 350);
  const debouncedAdminId = useDebouncedValue(adminIdInput, 350);

  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());

  const updateUrl = (updates: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === undefined || v === "" || (k === "page" && Number(v) === 0)) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  useEffect(() => {
    const nextTid = debouncedTargetId.replace(/\D+/g, "");
    const nextAid = debouncedAdminId.replace(/\D+/g, "");
    if (nextTid !== urlTargetId || nextAid !== urlAdminId) {
      const next = new URLSearchParams(searchParams.toString());
      if (nextTid) next.set("targetId", nextTid);
      else next.delete("targetId");
      if (nextAid) next.set("adminId", nextAid);
      else next.delete("adminId");
      next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  }, [
    debouncedTargetId,
    debouncedAdminId,
    pathname,
    router,
    searchParams,
    urlTargetId,
    urlAdminId,
  ]);

  const parsedTargetId = Number(urlTargetId);
  const parsedAdminId = Number(urlAdminId);

  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminAuditLogs({
      action: urlAction || undefined,
      targetType: urlTargetType || undefined,
      targetId:
        Number.isInteger(parsedTargetId) && parsedTargetId > 0
          ? parsedTargetId
          : undefined,
      adminId:
        Number.isInteger(parsedAdminId) && parsedAdminId > 0
          ? parsedAdminId
          : undefined,
      from: urlFrom || undefined,
      to: urlTo || undefined,
      page: urlPage,
      size: PAGE_SIZE,
    });

  const logs = useMemo(() => data?.content ?? [], [data?.content]);
  const totalPages = data?.totalPages ?? 0;
  const totalElements = data?.totalElements ?? 0;
  const hasFilters = Boolean(
    urlAction || urlTargetType || urlTargetId || urlAdminId || urlFrom || urlTo
  );

  const toggleExpand = useCallback((id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const columns: Column<AdminAuditLogItem>[] = useMemo(
    () => [
      {
        key: "createdAt",
        header: "Thời gian",
        render: (row) => (
          <span className="text-caption text-text-secondary tabular whitespace-nowrap">
            {formatDateTime(row.createdAt)}
          </span>
        ),
      },
      {
        key: "admin",
        header: "Quản trị viên",
        render: (row) => (
          <div className="min-w-40 space-y-0.5">
            <p className="text-small font-medium text-text">
              {row.adminName || formatDisplayCode("USR", row.adminId)}
            </p>
            <p className="text-caption text-text-tertiary">
              {row.adminEmail || `#${row.adminId}`}
            </p>
          </div>
        ),
      },
      {
        key: "action",
        header: "Hành động",
        render: (row) => (
          <span className="inline-flex rounded-full border border-border-brand bg-primary-50/70 px-2.5 py-0.5 text-caption font-semibold text-primary-700 whitespace-nowrap">
            {getAuditActionLabel(row.action)}
          </span>
        ),
      },
      {
        key: "target",
        header: "Đối tượng",
        render: (row) => {
          const label = getAuditTargetTypeLabel(row.targetType);
          const href = getAuditTargetHref(row.targetType, row.targetId);
          const text =
            row.targetId != null ? `${label} #${row.targetId}` : label;
          return href ? (
            <Link
              href={href}
              className="text-small font-medium text-text-link hover:underline whitespace-nowrap tabular"
            >
              {text}
            </Link>
          ) : (
            <span className="text-small text-text-secondary whitespace-nowrap tabular">
              {text}
            </span>
          );
        },
      },
      {
        key: "detail",
        header: "Chi tiết",
        render: (row) => {
          if (!row.detail) {
            return <span className="text-caption text-text-tertiary">—</span>;
          }
          const isLong = row.detail.length > DETAIL_TRUNCATE_LEN;
          const expanded = expandedIds.has(row.id);
          const displayText =
            isLong && !expanded
              ? `${row.detail.slice(0, DETAIL_TRUNCATE_LEN)}…`
              : row.detail;

          return (
            <div className="max-w-80 space-y-1">
              <p
                title={row.detail}
                className="text-small text-text-secondary whitespace-pre-line break-words"
              >
                {displayText}
              </p>
              {isLong && (
                <button
                  type="button"
                  onClick={() => toggleExpand(row.id)}
                  className="text-caption font-medium text-text-link hover:underline"
                >
                  {expanded ? "Thu gọn" : "Xem đầy đủ"}
                </button>
              )}
            </div>
          );
        },
      },
    ],
    [expandedIds, toggleExpand]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1 text-text">Nhật ký thao tác hệ thống</h1>
          <p className="mt-1 text-small text-text-secondary tabular">
            {totalElements} bản ghi · GMT+7 (Asia/Ho_Chi_Minh)
            {isFetching && !isLoading ? " · Đang cập nhật..." : ""}
          </p>
        </div>

        <CsvExportButton
          resource="audit-logs"
          params={{
            from: urlFrom || undefined,
            to: urlTo || undefined,
          }}
        />
      </div>

      {/* Bộ lọc */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-3">
            <Select
              label="Hành động"
              aria-label="Lọc theo hành động"
              value={urlAction}
              options={AUDIT_ACTION_OPTIONS}
              onChange={(e) => updateUrl({ action: e.target.value, page: 0 })}
            />
          </div>
          <div className="lg:col-span-2">
            <Select
              label="Loại đối tượng"
              aria-label="Lọc theo loại đối tượng"
              value={urlTargetType}
              options={AUDIT_TARGET_TYPE_OPTIONS}
              onChange={(e) =>
                updateUrl({ targetType: e.target.value, page: 0 })
              }
            />
          </div>
          <div className="lg:col-span-1">
            <Input
              label="ID ĐT"
              aria-label="Lọc theo mã đối tượng"
              placeholder="VD: 12"
              inputMode="numeric"
              value={targetIdInput}
              onChange={(e) => setTargetIdInput(e.target.value)}
            />
          </div>
          <div className="lg:col-span-1">
            <Input
              label="Admin"
              aria-label="Lọc theo ID quản trị viên"
              placeholder="VD: 1"
              inputMode="numeric"
              value={adminIdInput}
              onChange={(e) => setAdminIdInput(e.target.value)}
            />
          </div>
          <div className="lg:col-span-2">
            <Input
              type="date"
              label="Từ ngày"
              aria-label="Từ ngày"
              value={urlFrom}
              onChange={(e) => updateUrl({ from: e.target.value, page: 0 })}
            />
          </div>
          <div className="lg:col-span-2">
            <Input
              type="date"
              label="Đến ngày"
              aria-label="Đến ngày"
              value={urlTo}
              onChange={(e) => updateUrl({ to: e.target.value, page: 0 })}
            />
          </div>
          <div className="lg:col-span-1 flex justify-end">
            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setTargetIdInput("");
                  setAdminIdInput("");
                  router.replace(pathname, { scroll: false });
                }}
              >
                Đặt lại
              </Button>
            )}
          </div>
        </div>
      </Card>

      {isError ? (
        <ErrorState
          message={
            isApiError(error)
              ? error.message
              : "Không tải được nhật ký thao tác hệ thống."
          }
          onRetry={() => void refetch()}
        />
      ) : !isLoading && logs.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            icon={<History className="size-8" aria-hidden="true" />}
            title="Chưa có bản ghi nhật ký phù hợp"
            description={
              hasFilters
                ? "Thử xóa bộ lọc hoặc mở rộng khoảng thời gian tìm kiếm."
                : "Mọi thao tác quản trị (khóa/mở khóa, ẩn đánh giá, xuất CSV...) sẽ được ghi nhận tại đây."
            }
            action={
              hasFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setTargetIdInput("");
                    setAdminIdInput("");
                    router.replace(pathname, { scroll: false });
                  }}
                >
                  Xóa bộ lọc
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <>
          <DataTable
            columns={columns}
            data={logs}
            keyExtractor={(row) => row.id}
            loading={isLoading}
            emptyText="Chưa có bản ghi nhật ký nào."
          />
          {totalPages > 1 && (
            <Pagination
              page={urlPage}
              totalPages={totalPages}
              totalElements={totalElements}
              pageSize={PAGE_SIZE}
              onPageChange={(nextPage) => updateUrl({ page: nextPage })}
            />
          )}
        </>
      )}
    </div>
  );
}
