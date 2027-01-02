"use client";

import { Loader2, X } from "lucide-react";

export interface PendingChatImage {
  localId: string;
  file: File;
  previewUrl: string;
  uploadedAttachmentId?: number;
}

export interface ChatAttachmentStripProps {
  items: PendingChatImage[];
  uploading: boolean;
  disabled: boolean;
  onRemove: (localId: string) => void;
}

export function ChatAttachmentStrip({
  items,
  uploading,
  disabled,
  onRemove,
}: ChatAttachmentStripProps) {
  if (items.length === 0) return null;

  return (
    <div
      aria-label="Ảnh chờ gửi"
      className="flex flex-wrap items-center gap-2 pb-1"
    >
      {items.map((item) => {
        const isUploadingItem = uploading && !item.uploadedAttachmentId;
        return (
          <div
            key={item.localId}
            className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-subtle"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.previewUrl}
              alt={item.file.name || "Ảnh xem trước"}
              className="size-full object-cover"
            />

            {isUploadingItem && (
              <div className="absolute inset-0 flex items-center justify-center bg-overlay">
                <Loader2
                  className="size-4 animate-spin text-text-inverse"
                  aria-hidden="true"
                />
              </div>
            )}

            <button
              type="button"
              disabled={disabled}
              onClick={() => onRemove(item.localId)}
              aria-label={`Gỡ ảnh ${item.file.name || ""}`.trim()}
              title="Gỡ ảnh"
              className="absolute right-0.5 top-0.5 inline-flex size-5 items-center justify-center rounded-full bg-surface/90 text-text shadow-xs hover:bg-danger-bg hover:text-danger disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-focus"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
