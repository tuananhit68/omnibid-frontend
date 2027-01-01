"use client";

import {
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { AlertCircle, Loader2, Send, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { ORDER_CHAT_MAX_LENGTH } from "../utils";

const COMPACT_COUNTER_THRESHOLD = 800;
const COMPACT_TEXTAREA_MAX_HEIGHT = 88;

export interface OrderChatComposerProps {
  sending: boolean;
  errorMessage?: string | null;
  onSend: (content: string) => Promise<boolean>;
  onClearError?: () => void;
  onInteract?: () => void;
  compact?: boolean;
}

export function OrderChatComposer({
  sending,
  errorMessage,
  onSend,
  onClearError,
  onInteract,
  compact = false,
}: OrderChatComposerProps) {
  const inputId = useId();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [content, setContent] = useState("");
  const trimmed = content.trim();
  const canSend =
    trimmed.length > 0 && trimmed.length <= ORDER_CHAT_MAX_LENGTH && !sending;

  const syncTextareaHeight = (el: HTMLTextAreaElement | null) => {
    if (!compact || !el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, COMPACT_TEXTAREA_MAX_HEIGHT)}px`;
  };

  const submitContent = async () => {
    if (!canSend) return;
    const ok = await onSend(trimmed);
    if (ok) {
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

  const showCompactCounter =
    compact && content.length >= COMPACT_COUNTER_THRESHOLD;

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "shrink-0 border-t border-border-subtle bg-surface",
        compact ? "px-2.5 py-2 space-y-1.5" : "p-3.5 space-y-2"
      )}
    >
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-3 py-2 text-caption text-danger-strong"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="flex items-end gap-2">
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
            disabled={sending}
            title={
              compact ? "Enter để gửi · Shift+Enter xuống dòng" : undefined
            }
            onFocus={() => onInteract?.()}
            onChange={(e) => {
              setContent(e.target.value);
              syncTextareaHeight(e.target);
              onInteract?.();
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
            aria-busy={sending || undefined}
            title="Gửi tin nhắn"
            className={cn(
              "inline-flex size-9 shrink-0 items-center justify-center rounded-full transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
              canSend
                ? "bg-primary-600 text-text-inverse hover:bg-primary-700"
                : "bg-surface-muted text-text-disabled cursor-not-allowed"
            )}
          >
            {sending ? (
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
            loading={sending}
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
