"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight, Search, X } from "lucide-react";
import {
  buildCategoryTree,
  filterCategoryTree,
  findCategoryAncestorIds,
  type CategoryTreeItem,
  type RecursiveCategoryNode,
} from "@/lib/category-tree";
import { cn } from "@/lib/cn";

export interface CategoryTreeSelectProps<T extends CategoryTreeItem> {
  categories: readonly T[];
  value?: number | null;
  onChange: (categoryId: number | undefined) => void;
  allLabel?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  ariaLabel?: string;
  showCount?: boolean;
  disabled?: boolean;
  className?: string;
}

export function CategoryTreeSelect<T extends CategoryTreeItem>({
  categories,
  value,
  onChange,
  allLabel = "Tất cả danh mục",
  placeholder,
  searchPlaceholder = "Tìm danh mục (cha - con)...",
  ariaLabel = "Chọn danh mục",
  showCount = false,
  disabled = false,
  className,
}: CategoryTreeSelectProps<T>) {
  const popoverId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [expandedMap, setExpandedMap] = useState<Record<number, boolean>>({});

  const fullTree = useMemo(() => buildCategoryTree(categories), [categories]);
  const selectedAncestors = useMemo(
    () => findCategoryAncestorIds(categories, value),
    [categories, value]
  );

  const { nodes: filteredTree, autoExpandedIds } = useMemo(
    () => filterCategoryTree(fullTree, keyword),
    [fullTree, keyword]
  );

  const selectedItem = useMemo(
    () => (value ? categories.find((c) => c.id === value) ?? null : null),
    [categories, value]
  );

  const selectedDisplayLabel = useMemo(() => {
    if (!selectedItem) return placeholder ?? allLabel;
    if (selectedItem.parentId != null) {
      const parent = categories.find((c) => c.id === selectedItem.parentId);
      if (parent) return `${parent.name} › ${selectedItem.name}`;
    }
    return selectedItem.name;
  }, [allLabel, categories, placeholder, selectedItem]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 10);

    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const toggleExpand = (id: number) => {
    setExpandedMap((prev) => {
      const currentlyExpanded =
        prev[id] ?? (selectedAncestors.has(id) || autoExpandedIds.has(id));
      return { ...prev, [id]: !currentlyExpanded };
    });
  };

  const handleSelect = (nextId: number | undefined) => {
    onChange(nextId);
    setOpen(false);
    setKeyword("");
  };

  const renderNode = (node: RecursiveCategoryNode<T>, depth: number) => {
    const { item, children } = node;
    const hasChildren = children.length > 0;
    const isSearching = keyword.trim().length > 0;
    const isExpanded = isSearching
      ? autoExpandedIds.has(item.id) || Boolean(expandedMap[item.id])
      : (expandedMap[item.id] ?? selectedAncestors.has(item.id));
    const isSelected = value === item.id;
    const count = item.activeAuctionCount;

    return (
      <div key={item.id} className="space-y-0.5">
        <div
          className={cn(
            "flex items-center gap-1 rounded-md transition-colors",
            depth > 0 && "pl-2"
          )}
        >
          {hasChildren ? (
            <button
              type="button"
              aria-label={
                isExpanded ? `Thu gọn ${item.name}` : `Mở rộng ${item.name}`
              }
              aria-expanded={isExpanded}
              onClick={() => toggleExpand(item.id)}
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-text-tertiary hover:bg-surface-subtle hover:text-text focus-visible:outline-2 focus-visible:outline-focus"
            >
              {isExpanded ? (
                <ChevronDown className="size-3.5" aria-hidden="true" />
              ) : (
                <ChevronRight className="size-3.5" aria-hidden="true" />
              )}
            </button>
          ) : (
            <span className="size-7 shrink-0" aria-hidden="true" />
          )}

          <button
            type="button"
            role="option"
            aria-selected={isSelected}
            onClick={() => handleSelect(item.id)}
            className={cn(
              "flex min-w-0 flex-1 items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-focus",
              depth === 0 ? "text-small" : "text-caption",
              isSelected
                ? "bg-primary-50 font-semibold text-primary-700"
                : "text-text hover:bg-surface-subtle"
            )}
          >
            <span className="truncate">{item.name}</span>
            <span className="inline-flex shrink-0 items-center gap-1.5">
              {showCount && typeof count === "number" && count > 0 && (
                <span className="text-caption tabular text-text-tertiary">
                  ({count})
                </span>
              )}
              {isSelected && (
                <Check className="size-3.5 text-primary-600" aria-hidden="true" />
              )}
            </span>
          </button>
        </div>

        {hasChildren && isExpanded && (
          <div className="ml-5 space-y-0.5 border-l border-border pl-1.5">
            {children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <button
        type="button"
        disabled={disabled}
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={popoverId}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex h-11 w-full items-center justify-between gap-2 rounded-lg border bg-surface px-3 text-left text-small transition-colors focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 disabled:opacity-60",
          open ? "border-primary-600" : "border-border-strong hover:border-primary-400"
        )}
      >
        <span
          className={cn(
            "truncate",
            selectedItem ? "font-medium text-text" : "text-text-secondary"
          )}
        >
          {selectedDisplayLabel}
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-text-tertiary transition-transform duration-150",
            open && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={popoverId}
          role="listbox"
          aria-label={ariaLabel}
          className="chat-popover-enter motion-reduce:animate-none absolute left-0 right-0 top-full z-50 mt-1.5 min-w-64 overflow-hidden rounded-xl border border-border-brand bg-surface shadow-md"
        >
          {/* Thanh tìm kiếm bỏ dấu tiếng Việt */}
          <div className="border-b border-border-subtle p-2.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-text-tertiary"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                aria-label={searchPlaceholder}
                placeholder={searchPlaceholder}
                className="h-9 w-full rounded-lg border border-border-strong bg-surface-subtle pl-8 pr-8 text-small text-text placeholder:text-text-placeholder focus-visible:border-primary-600 focus-visible:bg-surface focus-visible:outline-2 focus-visible:outline-focus"
              />
              {keyword && (
                <button
                  type="button"
                  aria-label="Xóa từ khóa tìm danh mục"
                  onClick={() => setKeyword("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-text-tertiary hover:text-text"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto p-2 space-y-0.5">
            {/* Dòng Tất cả danh mục ở trên cùng */}
            {!keyword.trim() && (
              <button
                type="button"
                role="option"
                aria-selected={!value}
                onClick={() => handleSelect(undefined)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-small transition-colors focus-visible:outline-2 focus-visible:outline-focus",
                  !value
                    ? "bg-primary-50 font-semibold text-primary-700"
                    : "text-text hover:bg-surface-subtle"
                )}
              >
                <span>{allLabel}</span>
                {!value && (
                  <Check className="size-3.5 text-primary-600" aria-hidden="true" />
                )}
              </button>
            )}

            {filteredTree.length === 0 ? (
              <p className="px-3 py-6 text-center text-small text-text-tertiary">
                Không tìm thấy danh mục phù hợp.
              </p>
            ) : (
              filteredTree.map((node) => renderNode(node, 0))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
