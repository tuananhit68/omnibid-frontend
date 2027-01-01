"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, BookmarkPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/types";
import { getErrorMessage } from "@/lib/errors";
import { useSavedSearches } from "../hooks";
import {
  generateSavedSearchLabel,
  hasSaveableSearchCriteria,
  type SavedSearchCriteria,
} from "../utils";

export interface SaveSearchButtonProps {
  criteria: SavedSearchCriteria;
}

export function SaveSearchButton({ criteria }: SaveSearchButtonProps) {
  const toast = useToast();
  const { isGuest, isAdmin, isSaving, saveSearch } = useSavedSearches();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (isAdmin || !hasSaveableSearchCriteria(criteria)) {
    return null;
  }

  const suggestedLabel = generateSavedSearchLabel(criteria);

  const handleOpen = () => {
    setLabel(suggestedLabel);
    setErrorMsg(null);
    setOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    try {
      await saveSearch({
        label: label.trim() || suggestedLabel,
        queryText: criteria.queryText?.trim() || null,
        categoryId: criteria.categoryId ?? null,
        categoryName: criteria.categoryName ?? null,
        minPrice: criteria.minPrice ?? null,
        maxPrice: criteria.maxPrice ?? null,
        sortBy: criteria.sortBy ?? null,
      });
      toast.success("Đã lưu bộ lọc tìm kiếm.");
      setOpen(false);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? getErrorMessage(err.code, err.message)
          : getErrorMessage("INTERNAL_ERROR");
      setErrorMsg(msg);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="md"
        leftIcon={<BookmarkPlus className="size-4" aria-hidden="true" />}
        onClick={handleOpen}
        className="shrink-0"
      >
        Lưu bộ lọc
      </Button>

      <Modal
        open={open}
        onClose={() => {
          if (!isSaving) setOpen(false);
        }}
        title="Lưu bộ lọc tìm kiếm"
        maxWidth="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-lg bg-surface-subtle p-3 text-caption text-text-secondary">
            <span className="font-semibold text-text block mb-0.5">
              Tiêu chí hiện tại
            </span>
            <span>{suggestedLabel}</span>
          </div>

          <Input
            label="Tên gợi nhớ (tùy chọn)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={100}
            placeholder={suggestedLabel}
            hint="Giúp bạn chọn nhanh bộ lọc khi bấm vào ô tìm kiếm."
          />

          {isGuest && (
            <p className="text-caption text-text-tertiary">
              Bạn chưa đăng nhập — bộ lọc được lưu tạm tối đa 5 mục trên trình
              duyệt này. Đăng nhập để lưu đồng bộ tới 10 bộ lọc và nhận thông báo phiên mới.
            </p>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-3 py-2 text-small text-danger-strong"
            >
              <AlertCircle
                className="size-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setOpen(false)}
              disabled={isSaving}
            >
              Hủy
            </Button>
            <Button type="submit" variant="primary" size="md" loading={isSaving}>
              Lưu bộ lọc
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
