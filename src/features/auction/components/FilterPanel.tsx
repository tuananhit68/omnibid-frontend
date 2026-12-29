"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Input } from "@/components/ui/Input";
import { Radio } from "@/components/ui/Radio";
import { Button } from "@/components/ui/Button";
import { ChevronDownIcon, ChevronRightIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { buildCategoryTree } from "@/lib/category";
import { AUCTION_STATUS_META, AuctionStatus } from "@/types/enums";
import type { Category } from "../types";

export type EndingInOption = "" | "1h" | "24h" | "7d";

export const ENDING_IN_OPTIONS: Array<{ value: EndingInOption; label: string }> = [
  { value: "", label: "Bất kỳ" },
  { value: "1h", label: "Trong 1 giờ" },
  { value: "24h", label: "Trong 24 giờ" },
  { value: "7d", label: "Trong 7 ngày" },
];

export const LIST_STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "", label: "Tất cả" },
  { value: AuctionStatus.ACTIVE, label: AUCTION_STATUS_META[AuctionStatus.ACTIVE].label },
  {
    value: AuctionStatus.SCHEDULED,
    label: AUCTION_STATUS_META[AuctionStatus.SCHEDULED].label,
  },
];

export interface FilterPanelProps {
  categories: Category[];
  categoryId?: number;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  endingIn?: EndingInOption;
  onCategoryChange: (id?: number) => void;
  onStatusChange: (status?: string) => void;
  onPriceChange: (min?: number, max?: number) => void;
  onEndingInChange: (value: EndingInOption) => void;
  onReset: () => void;
  inSheet?: boolean;
}

export function FilterPanel({
  categories,
  categoryId,
  status,
  minPrice,
  maxPrice,
  endingIn = "",
  onCategoryChange,
  onStatusChange,
  onPriceChange,
  onEndingInChange,
  onReset,
  inSheet = false,
}: FilterPanelProps) {
  const [minDraft, setMinDraft] = useState(minPrice ? String(minPrice) : "");
  const [maxDraft, setMaxDraft] = useState(maxPrice ? String(maxPrice) : "");
  const [priceError, setPriceError] = useState<string | null>(null);
  const [syncedPriceKey, setSyncedPriceKey] = useState(
    `${minPrice ?? ""}-${maxPrice ?? ""}`
  );
  const [expandedParents, setExpandedParents] = useState<Record<number, boolean>>(
    {}
  );

  const currentPriceKey = `${minPrice ?? ""}-${maxPrice ?? ""}`;
  if (currentPriceKey !== syncedPriceKey) {
    setSyncedPriceKey(currentPriceKey);
    setMinDraft(minPrice ? String(minPrice) : "");
    setMaxDraft(maxPrice ? String(maxPrice) : "");
    setPriceError(null);
  }

  const categoryTree = useMemo(
    () => buildCategoryTree(categories),
    [categories]
  );

  const selectedParentId = useMemo(() => {
    if (!categoryId) return null;
    const found = categories.find((c) => c.id === categoryId);
    if (!found) return null;
    return found.parentId ?? found.id;
  }, [categories, categoryId]);

  const toggleParent = (parentId: number) => {
    setExpandedParents((prev) => {
      const current = prev[parentId] ?? parentId === selectedParentId;
      return { ...prev, [parentId]: !current };
    });
  };

  const handleApplyPrice = (e: FormEvent) => {
    e.preventDefault();
    const parsedMin = minDraft.trim() ? Number(minDraft.trim()) : undefined;
    const parsedMax = maxDraft.trim() ? Number(maxDraft.trim()) : undefined;
    const validMin =
      parsedMin && !Number.isNaN(parsedMin) && parsedMin > 0
        ? Math.floor(parsedMin)
        : undefined;
    const validMax =
      parsedMax && !Number.isNaN(parsedMax) && parsedMax > 0
        ? Math.floor(parsedMax)
        : undefined;

    if (validMin !== undefined && validMax !== undefined && validMin > validMax) {
      setPriceError("Giá tối thiểu không được lớn hơn giá tối đa.");
      return;
    }

    setPriceError(null);
    onPriceChange(validMin, validMax);
  };

  return (
    <div
      className={
        inSheet
          ? "space-y-5"
          : "space-y-5 rounded-xl border border-border-brand bg-surface p-5"
      }
    >
      {!inSheet && (
        <div className="flex items-center justify-between border-b border-border-subtle pb-3">
          <h2 className="text-h4 text-text">Bộ lọc</h2>
          <Button variant="ghost" size="sm" onClick={onReset}>
            Xóa bộ lọc
          </Button>
        </div>
      )}

      {/* Danh mục 2 cấp */}
      <fieldset className="space-y-1.5">
        <legend className="mb-1.5 block text-small font-semibold text-text">
          Danh mục
        </legend>

        <button
          type="button"
          onClick={() => onCategoryChange(undefined)}
          className={cn(
            "flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-small transition-colors",
            !categoryId
              ? "bg-primary-50 font-semibold text-primary-600"
              : "text-text hover:bg-surface-subtle"
          )}
        >
          <span>Tất cả danh mục</span>
        </button>

        <div className="space-y-0.5">
          {categoryTree.map((parent) => {
            const hasChildren = parent.children.length > 0;
            const isExpanded =
              expandedParents[parent.id] ?? parent.id === selectedParentId;
            const isParentSelected = categoryId === parent.id;
            const parentCount = parent.activeAuctionCount ?? 0;

            return (
              <div key={parent.id} className="space-y-0.5">
                <div className="flex items-center gap-1">
                  {hasChildren ? (
                    <button
                      type="button"
                      aria-label={
                        isExpanded
                          ? `Thu gọn ${parent.name}`
                          : `Mở rộng ${parent.name}`
                      }
                      aria-expanded={isExpanded}
                      onClick={() => toggleParent(parent.id)}
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-text-tertiary hover:bg-surface-subtle hover:text-text"
                    >
                      {isExpanded ? (
                        <ChevronDownIcon className="size-4" />
                      ) : (
                        <ChevronRightIcon className="size-4" />
                      )}
                    </button>
                  ) : (
                    <span className="size-7 shrink-0" aria-hidden="true" />
                  )}

                  <button
                    type="button"
                    onClick={() => onCategoryChange(parent.id)}
                    className={cn(
                      "flex min-w-0 flex-1 items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-small transition-colors",
                      isParentSelected
                        ? "bg-primary-50 font-semibold text-primary-600"
                        : parentCount === 0
                          ? "text-text-tertiary hover:bg-surface-subtle hover:text-text"
                          : "text-text hover:bg-surface-subtle"
                    )}
                  >
                    <span className="truncate">{parent.name}</span>
                    {parentCount > 0 && (
                      <span className="shrink-0 text-caption tabular text-text-tertiary">
                        ({parentCount})
                      </span>
                    )}
                  </button>
                </div>

                {hasChildren && isExpanded && (
                  <div className="ml-7 space-y-0.5 border-l border-border-subtle pl-2">
                    {parent.children.map((child) => {
                      const isChildSelected = categoryId === child.id;
                      const childCount = child.activeAuctionCount ?? 0;
                      return (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => onCategoryChange(child.id)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-caption transition-colors",
                            isChildSelected
                              ? "bg-primary-50 font-semibold text-primary-600"
                              : childCount === 0
                                ? "text-text-tertiary hover:bg-surface-subtle hover:text-text"
                                : "text-text-secondary hover:bg-surface-subtle hover:text-text"
                          )}
                        >
                          <span className="truncate">{child.name}</span>
                          {childCount > 0 && (
                            <span className="shrink-0 tabular text-text-tertiary">
                              ({childCount})
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>

      {/* Trạng thái */}
      <fieldset className="space-y-1 border-t border-border-subtle pt-4">
        <legend className="block text-small font-semibold text-text mb-1">
          Trạng thái
        </legend>
        <div className="flex flex-col">
          {LIST_STATUS_OPTIONS.map((opt) => (
            <Radio
              key={opt.value || "all"}
              name={inSheet ? "status-sheet" : "status-desktop"}
              label={opt.label}
              checked={(status ?? "") === opt.value}
              onChange={() => onStatusChange(opt.value || undefined)}
            />
          ))}
        </div>
      </fieldset>

      {/* Kết thúc trong */}
      <fieldset className="space-y-1 border-t border-border-subtle pt-4">
        <legend className="block text-small font-semibold text-text mb-1">
          Kết thúc trong
        </legend>
        <div className="flex flex-col">
          {ENDING_IN_OPTIONS.map((opt) => (
            <Radio
              key={opt.value || "any"}
              name={inSheet ? "ending-sheet" : "ending-desktop"}
              label={opt.label}
              checked={endingIn === opt.value}
              onChange={() => onEndingInChange(opt.value)}
            />
          ))}
        </div>
      </fieldset>

      {/* Khoảng giá hiện tại */}
      <form
        onSubmit={handleApplyPrice}
        className="space-y-3 border-t border-border-subtle pt-4"
      >
        <p className="text-small font-semibold text-text">Khoảng giá hiện tại (₫)</p>
        <div className="grid grid-cols-2 gap-2">
          <Input
            label="Từ"
            type="number"
            min={0}
            step={100000}
            placeholder="0"
            value={minDraft}
            onChange={(e) => {
              setMinDraft(e.target.value);
              if (priceError) setPriceError(null);
            }}
          />
          <Input
            label="Đến"
            type="number"
            min={0}
            step={100000}
            placeholder="Tối đa"
            value={maxDraft}
            onChange={(e) => {
              setMaxDraft(e.target.value);
              if (priceError) setPriceError(null);
            }}
          />
        </div>
        {priceError && (
          <p role="alert" className="text-caption text-danger">
            {priceError}
          </p>
        )}
        <Button type="submit" variant="secondary" size="md" className="w-full min-h-11 md:min-h-9">
          Áp dụng khoảng giá
        </Button>
      </form>
    </div>
  );
}
