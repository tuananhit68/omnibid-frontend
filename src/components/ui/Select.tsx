import {
  forwardRef,
  useId,
  type SelectHTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";
import { AlertCircleIcon, ChevronDownIcon } from "../icons";

export interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  label?: string;
  hint?: string;
  error?: string;
  options?: SelectOption[];
  controlSize?: "md" | "lg";
  children?: ReactNode;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      id: customId,
      label,
      hint,
      error,
      options,
      controlSize = "lg",
      required,
      disabled,
      className,
      children,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const id = customId || generatedId;
    const hintId = `${id}-hint`;
    const errorId = `${id}-error`;

    const hasError = Boolean(error);
    const describedBy = [
      hasError ? errorId : null,
      hint && !hasError ? hintId : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={id}
            className="block text-small font-semibold text-text select-none"
          >
            {label}
            {required && <span className="ml-1 text-danger">*</span>}
          </label>
        )}

        <div className="relative flex items-center">
          <select
            ref={ref}
            id={id}
            required={required}
            disabled={disabled}
            aria-invalid={hasError ? "true" : undefined}
            aria-describedby={describedBy}
            className={cn(
              "w-full text-body-lg md:text-body leading-normal text-text appearance-none whitespace-nowrap transition-colors rounded-md",
              "bg-surface-subtle border border-border-brand",
              "focus-visible:border-primary-600 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
              "disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-surface-muted",
              controlSize === "lg"
                ? "min-h-11 py-2 pl-3.5 pr-10"
                : "min-h-10 py-1.5 pl-3 pr-10 text-body-lg md:text-small leading-normal",
              hasError && "border-danger focus-visible:border-danger focus-visible:outline-danger",
              className
            )}
            {...props}
          >
            {options
              ? options.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                  >
                    {opt.label}
                  </option>
                ))
              : children}
          </select>

          <div className="absolute right-3.5 pointer-events-none text-text-tertiary">
            <ChevronDownIcon className="size-4" />
          </div>
        </div>

        {hasError ? (
          <p
            id={errorId}
            className="flex items-center gap-1.5 text-caption text-danger"
          >
            <AlertCircleIcon className="size-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        ) : hint ? (
          <p id={hintId} className="text-caption text-text-tertiary">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

Select.displayName = "Select";

