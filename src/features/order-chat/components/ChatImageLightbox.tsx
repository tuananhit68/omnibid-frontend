"use client";

import { useRef } from "react";
import { ExternalLink, X } from "lucide-react";
import { useDialogFocusTrap } from "@/components/ui/useDialogFocusTrap";
import type { ChatAttachment } from "@/lib/api/contract";

export interface ChatImageLightboxProps {
  attachment: ChatAttachment | null;
  onClose: () => void;
}

export function ChatImageLightbox({
  attachment,
  onClose,
}: ChatImageLightboxProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useDialogFocusTrap(Boolean(attachment), dialogRef, onClose);

  if (!attachment) return null;

  const altText = attachment.originalFilename?.trim() || "Ảnh trong tin nhắn";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Xem ảnh phóng to: ${altText}`}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-w-full flex-col items-center gap-3"
      >
        <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-border-brand bg-surface px-3.5 py-2 shadow-md">
          <p className="min-w-0 flex-1 truncate text-small font-medium text-text">
            {altText}
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            <a
              href={attachment.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface-subtle px-2.5 text-caption font-medium text-text-link hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-focus"
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
              <span>Mở ảnh gốc</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng xem ảnh"
              title="Đóng"
              className="inline-flex size-8 items-center justify-center rounded-md text-text-secondary hover:bg-danger-bg hover:text-danger focus-visible:outline-2 focus-visible:outline-focus"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-border-brand bg-surface p-1 shadow-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={attachment.url}
            alt={altText}
            className="chat-lightbox-img block rounded-lg object-contain"
          />
        </div>
      </div>
    </div>
  );
}
