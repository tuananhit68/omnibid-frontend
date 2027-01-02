"use client";

import {
  useCallback,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  Send,
  SendHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import {
  CHAT_IMAGE_ACCEPT,
  CHAT_MAX_ATTACHMENTS_PER_MESSAGE,
} from "../attachments-api";
import {
  useChatImageQueue,
  type ChatAttachmentTarget,
} from "../useChatImageQueue";
import { ORDER_CHAT_MAX_LENGTH } from "../utils";
import { ChatAttachmentStrip } from "./ChatAttachmentStrip";

const COMPACT_COUNTER_THRESHOLD = 800;
const COMPACT_TEXTAREA_MAX_HEIGHT = 88;

export interface ChatComposerSendPayload {
  content: string;
  attachmentIds?: number[];
}

export interface OrderChatComposerProps {
  sending: boolean;
  errorMessage?: string | null;
  onSend: (payload: ChatComposerSendPayload) => Promise<boolean>;
  onClearError?: () => void;
  onInteract?: () => void;
  compact?: boolean;
  attachmentTarget?: ChatAttachmentTarget;
}

export function OrderChatComposer({
  sending,
  errorMessage,
  onSend,
  onClearError,
  onInteract,
  compact = false,
  attachmentTarget,
}: OrderChatComposerProps) {
  const inputId = useId();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [content, setContent] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const canAttach = Boolean(attachmentTarget);
  const handleQueueActivity = useCallback(() => {
    onClearError?.();
    onInteract?.();
  }, [onClearError, onInteract]);

  const {
    pendingImages,
    uploading,
    uploadError,
    setUploadError,
    enqueueImageFiles,
    removeImage,
    uploadAllPending,
    clearPendingImages,
  } = useChatImageQueue({
    canAttach,
    isBusy: sending,
    onActivity: handleQueueActivity,
  });

  const isBusy = sending || uploading;
  const trimmed = content.trim();
  const canSend =
    (trimmed.length > 0 || pendingImages.length > 0) &&
    trimmed.length <= ORDER_CHAT_MAX_LENGTH &&
    !isBusy;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    enqueueImageFiles(files);
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    if (!canAttach || isBusy) return;
    const files: File[] = [];
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.kind === "file") {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
    }
    if (files.length === 0) return;
    e.preventDefault();
    enqueueImageFiles(files);
  };

  const handleDragOver = (e: DragEvent<HTMLFormElement>) => {
    if (!canAttach || isBusy) return;
    if (e.dataTransfer?.types?.includes("Files")) {
      e.preventDefault();
      if (!isDragging) setIsDragging(true);
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLFormElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLFormElement>) => {
    setIsDragging(false);
    if (!canAttach || isBusy) return;
    const files = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
    if (files.length === 0) return;
    e.preventDefault();
    enqueueImageFiles(files);
  };

  const syncTextareaHeight = (el: HTMLTextAreaElement | null) => {
    if (!compact || !el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, COMPACT_TEXTAREA_MAX_HEIGHT)}px`;
  };

  const submitContent = async () => {
    if (!canSend) return;
    setUploadError(null);
    onClearError?.();

    let attachmentIds: number[] | undefined;
    if (pendingImages.length > 0 && attachmentTarget) {
      const result = await uploadAllPending(attachmentTarget);
      if (!result.ok) return;
      attachmentIds = result.ids.length > 0 ? result.ids : undefined;
    }

    const ok = await onSend({ content: trimmed, attachmentIds });
    if (ok) {
      clearPendingImages();
      setContent("");
      if (compact && textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitContent();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submitContent();
    }
  };

  const displayedError = uploadError ?? errorMessage;
  const showCompactCounter =
    compact && content.length >= COMPACT_COUNTER_THRESHOLD;

  return (
    <form
      onSubmit={handleSubmit}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "shrink-0 border-t border-border-subtle bg-surface transition-colors",
        compact ? "px-2.5 py-2 space-y-1.5" : "p-3.5 space-y-2",
        isDragging && "bg-primary-50/50 ring-2 ring-inset ring-primary-500"
      )}
    >
      {displayedError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-3 py-2 text-caption text-danger-strong"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{displayedError}</span>
        </div>
      )}

      <ChatAttachmentStrip
        items={pendingImages}
        uploading={uploading}
        disabled={isBusy}
        onRemove={removeImage}
      />

      <div className="flex items-end gap-1.5 sm:gap-2">
        {canAttach && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept={CHAT_IMAGE_ACCEPT}
              multiple
              onChange={handleFileChange}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
            />
            <button
              type="button"
              disabled={
                isBusy ||
                pendingImages.length >= CHAT_MAX_ATTACHMENTS_PER_MESSAGE
              }
              onClick={() => {
                onInteract?.();
                fileInputRef.current?.click();
              }}
              aria-label="Đính kèm hình ảnh"
              title="Đính kèm ảnh (JPG, PNG, WebP, GIF · tối đa 10 MB, 5 ảnh)"
              className={cn(
                "inline-flex shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors motion-reduce:transition-none hover:bg-surface-subtle hover:text-primary-600 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
                compact ? "size-9" : "size-10"
              )}
            >
              <ImagePlus className="size-4.5" aria-hidden="true" />
            </button>
          </>
        )}

        <div className="min-w-0 flex-1">
          <label htmlFor={inputId} className="sr-only">
            Nhập tin nhắn
          </label>
          <textarea
            ref={textareaRef}
            id={inputId}
            rows={compact ? 1 : 2}
            maxLength={ORDER_CHAT_MAX_LENGTH}
            value={content}
            disabled={isBusy}
            title={
              compact ? "Enter để gửi · Shift+Enter xuống dòng" : undefined
            }
            onFocus={() => onInteract?.()}
            onPaste={handlePaste}
            onChange={(e) => {
              setContent(e.target.value);
              syncTextareaHeight(e.target);
              onInteract?.();
              if (uploadError) setUploadError(null);
              if (errorMessage) onClearError?.();
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              compact
                ? "Nhập tin nhắn..."
                : "Nhập tin nhắn… (Enter để gửi, Shift+Enter xuống dòng)"
            }
            className={cn(
              "block w-full resize-none border border-border-strong bg-surface-subtle text-body-lg md:text-small text-text placeholder:text-text-placeholder focus-visible:border-primary-600 focus-visible:bg-surface focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 disabled:opacity-60",
              compact
                ? "max-h-22 overflow-y-auto rounded-2xl px-3.5 py-2 leading-snug"
                : "rounded-lg px-3 py-2"
            )}
          />
        </div>

        {compact ? (
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Gửi tin nhắn"
            aria-busy={isBusy || undefined}
            title="Gửi tin nhắn"
            className={cn(
              "inline-flex size-9 shrink-0 items-center justify-center rounded-full transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
              canSend
                ? "bg-primary-600 text-text-inverse hover:bg-primary-700"
                : "bg-surface-muted text-text-disabled cursor-not-allowed"
            )}
          >
            {isBusy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <SendHorizontal className="size-4" aria-hidden="true" />
            )}
          </button>
        ) : (
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isBusy}
            disabled={!canSend}
            leftIcon={<Send className="size-4" aria-hidden="true" />}
            aria-label="Gửi tin nhắn"
            className="shrink-0"
          >
            Gửi
          </Button>
        )}
      </div>

      {compact ? (
        showCompactCounter && (
          <div className="flex justify-end pr-1 text-caption tabular text-warning-strong">
            <span>
              {content.length}/{ORDER_CHAT_MAX_LENGTH}
            </span>
          </div>
        )
      ) : (
        <div className="flex items-center justify-between text-caption text-text-tertiary tabular">
          <span>Enter để gửi · Shift+Enter xuống dòng</span>
          <span>
            {content.length}/{ORDER_CHAT_MAX_LENGTH}
          </span>
        </div>
      )}
    </form>
  );
}
