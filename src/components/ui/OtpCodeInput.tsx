"use client";

import {
  useId,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
  type ChangeEvent,
} from "react";
import { cn } from "@/lib/cn";

export interface OtpCodeInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  label?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  id?: string;
}

export function OtpCodeInput({
  value,
  onChange,
  length = 6,
  label,
  hint,
  error,
  disabled = false,
  autoFocus = false,
  id,
}: OtpCodeInputProps) {
  const generatedId = useId();
  const baseId = id ?? generatedId;
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const digits = Array.from({ length }, (_, idx) => value[idx] ?? "");

  const focusIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(length - 1, index));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const updateAt = (index: number, nextDigits: string[]) => {
    const joined = nextDigits.join("").slice(0, length);
    onChange(joined);
    if (index < length - 1 && nextDigits[index]) {
      focusIndex(index + 1);
    }
  };

  const handleChange = (index: number, e: ChangeEvent<HTMLInputElement>) => {
    const onlyDigits = e.target.value.replace(/\D/g, "");
    if (!onlyDigits) {
      const next = [...digits];
      next[index] = "";
      onChange(next.join(""));
      return;
    }

    if (onlyDigits.length > 1) {
      const next = [...digits];
      for (let i = 0; i < onlyDigits.length && index + i < length; i++) {
        next[index + i] = onlyDigits[i];
      }
      onChange(next.join("").slice(0, length));
      focusIndex(Math.min(index + onlyDigits.length, length - 1));
      return;
    }

    const next = [...digits];
    next[index] = onlyDigits[0];
    updateAt(index, next);
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const next = [...digits];
        next[index] = "";
        onChange(next.join(""));
      } else if (index > 0) {
        e.preventDefault();
        const next = [...digits];
        next[index - 1] = "";
        onChange(next.join(""));
        focusIndex(index - 1);
      }
      return;
    }

    if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      focusIndex(index - 1);
    } else if (e.key === "ArrowRight" && index < length - 1) {
      e.preventDefault();
      focusIndex(index + 1);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    focusIndex(Math.min(pasted.length, length - 1));
  };

  const describedBy = error
    ? `${baseId}-error`
    : hint
      ? `${baseId}-hint`
      : undefined;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={`${baseId}-0`}
          className="label mb-1.5 block text-text"
        >
          {label}
          <span className="ml-0.5 text-danger" aria-hidden="true">
            *
          </span>
        </label>
      )}

      <div
        role="group"
        aria-label={label ?? "Mã xác minh 6 chữ số"}
        aria-describedby={describedBy}
        className="grid grid-cols-6 gap-2 sm:gap-2.5"
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            id={`${baseId}-${index}`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={length}
            autoFocus={autoFocus && index === 0}
            disabled={disabled}
            value={digit}
            aria-label={`Chữ số thứ ${index + 1}`}
            aria-invalid={Boolean(error)}
            onChange={(e) => handleChange(index, e)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.currentTarget.select()}
            className={cn(
              "h-12 w-full rounded-md border bg-surface text-center text-h3 font-semibold text-text tabular transition-colors",
              "focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
              "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-text-tertiary",
              error
                ? "border-danger focus-visible:border-danger"
                : "border-border-brand focus-visible:border-primary-600"
            )}
          />
        ))}
      </div>

      {error ? (
        <p id={`${baseId}-error`} className="mt-1.5 text-caption text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${baseId}-hint`} className="mt-1.5 text-caption text-text-tertiary">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
