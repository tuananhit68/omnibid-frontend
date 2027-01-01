"use client";

import { useEffect, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useSavedSearches, type UnifiedSavedSearchItem } from "../hooks";
import { generateSavedSearchLabel } from "../utils";

export function useDismissSearchDropdown(
  open: boolean,
  containerRef: RefObject<HTMLElement | null>,
  onClose: () => void
): void {
  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open, containerRef, onClose]);
}

export interface SavedSearchDropdownProps {
  open: boolean;
  onClose: () => void;
  onSelect?: (item: UnifiedSavedSearchItem) => void;
  className?: string;
}

export function SavedSearchDropdown({
  open,
  onClose,
  onSelect,
  className,
}: SavedSearchDropdownProps) {
  const router = useRouter();
  const { items, isGuest, deletingId, applySearch, deleteSearch } =
    useSavedSearches();

  if (!open || items.length === 0) {
    return null;
  }

  const handleChoose = (item: UnifiedSavedSearchItem) => {
    const targetUrl = applySearch(item);
    onSelect?.(item);
    onClose();
    router.push(targetUrl);
  };

  return (
    <div
      role="region"
      aria-label="Bộ lọc tìm kiếm đã lưu"
      onMouseDown={(e) => e.preventDefault()}
      className={cn(
        "absolute inset-x-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl border border-border-brand bg-surface shadow-md",
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-border-subtle px-3 py-2">
        <span className="text-caption font-semibold text-text-secondary">
          Bộ lọc đã lưu
        </span>
        {isGuest && (
          <span className="text-caption text-text-tertiary">
            Lưu tạm trên trình duyệt
          </span>
        )}
      </div>

      <ul className="max-h-64 overflow-y-auto divide-y divide-border-subtle">
        {items.map((item) => {
          const summary = generateSavedSearchLabel(item);
          const showSubtitle = summary !== item.label;
          const isDeleting = deletingId === item.id;

          return (
            <li
              key={`${item.isGuest ? "g" : "u"}-${item.id}`}
              className="flex items-center gap-1 px-2 py-1 hover:bg-surface-subtle transition-colors"
            >
              <button
                type="button"
                onClick={() => handleChoose(item)}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-2 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-focus"
              >
                <Bookmark
                  className="size-4 shrink-0 text-primary-600"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-small font-medium text-text">
                    {item.label}
                  </span>
                  {showSubtitle && (
                    <span className="block truncate text-caption text-text-tertiary">
                      {summary}
                    </span>
                  )}
                </span>
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={(e) => {
                  e.stopPropagation();
                  deleteSearch(item);
                }}
                aria-label={`Xóa bộ lọc ${item.label}`}
                title="Xóa bộ lọc"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-text-tertiary hover:bg-danger-bg hover:text-danger focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
