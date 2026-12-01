import Link from "next/link";
import { cn } from "@/lib/cn";

export type LogoVariant =
  | "horizontal"
  | "stacked"
  | "symbol"
  | "symbol-small"
  | "wordmark";

export type LogoTone = "brand" | "inverse" | "mono";

export interface LogoProps {
  href?: string;
  variant?: LogoVariant;
  tone?: LogoTone;
  className?: string;
  svgClassName?: string;
}

const TONE_CLASS: Record<LogoTone, string> = {
  brand: "text-primary-700",
  inverse: "text-text-inverse",
  mono: "text-text",
};

const DEFAULT_SVG_CLASS: Record<LogoVariant, string> = {
  horizontal: "h-9 w-auto",
  stacked: "h-16 w-auto",
  symbol: "size-12",
  "symbol-small": "size-8",
  wordmark: "h-6 w-auto",
};

function SymbolPaths({ reversed = false }: { reversed?: boolean }) {
  if (reversed) {
    return (
      <>
        <path
          fill="currentColor"
          d="M 225.6 154.1 A 101 101 0 1 1 101.9 30.4 L 110.7 63.3 A 67 67 0 1 0 192.7 145.3 Z"
        />
        <path
          fill="currentColor"
          d="M 161.9 30.4 L 225.6 94.1 L 200.1 119.5 L 176.2 95.6 L 126.2 145.7 A 11.2 11.2 0 0 1 110.3 129.8 L 160.4 79.8 L 136.5 55.9 Z"
        />
      </>
    );
  }
  return (
    <>
      <path
        fill="currentColor"
        d="M 226.5 154.4 A 102 102 0 1 1 101.6 29.5 L 110.9 64.2 A 66 66 0 1 0 191.8 145.1 Z"
      />
      <path
        fill="currentColor"
        d="M 161.9 29 L 227 94.1 L 200.1 120.9 L 176.1 96.9 L 126.6 146.4 A 12 12 0 0 1 109.6 129.4 L 159.1 79.9 L 135.1 55.9 Z"
      />
    </>
  );
}

function LogoGraphic({
  variant,
  tone,
  className,
}: {
  variant: LogoVariant;
  tone: LogoTone;
  className?: string;
}) {
  const svgClasses = cn("shrink-0", DEFAULT_SVG_CLASS[variant], className);

  if (variant === "symbol") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 256 256"
        aria-hidden="true"
        focusable="false"
        className={svgClasses}
      >
        <g>
          <SymbolPaths reversed={tone === "inverse"} />
        </g>
      </svg>
    );
  }

  if (variant === "symbol-small") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 256 256"
        aria-hidden="true"
        focusable="false"
        className={svgClasses}
      >
        <g>
          <path
            fill="currentColor"
            d="M 230.4 155.4 A 106 106 0 1 1 100.6 25.6 L 111.4 66.2 A 64 64 0 1 0 189.8 144.6 Z"
          />
          <path
            fill="currentColor"
            d="M 164.8 26.2 L 229.8 91.2 L 198.7 122.3 L 176.8 100.4 L 132.2 145 A 15 15 0 0 1 111 123.8 L 155.6 79.2 L 133.7 57.3 Z"
          />
        </g>
      </svg>
    );
  }

  if (variant === "wordmark") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 682 160"
        aria-hidden="true"
        focusable="false"
        className={svgClasses}
      >
        <g>
          <path
            fill="currentColor"
            fillRule="evenodd"
            d="M 86 22 A 58 58 0 1 1 85.9 22 Z M 86 42 A 38 38 0 1 1 85.9 42 Z"
          />
          <path
            fill="currentColor"
            d="M 162 136 V 58 H 181 V 59.8 A 36 36 0 0 1 224 67.1 A 36 36 0 0 1 286 92 V 136 H 266 V 92 A 16 16 0 0 0 234 92 V 136 H 214 V 92 A 16 16 0 0 0 182 92 V 136 Z"
          />
          <path
            fill="currentColor"
            d="M 304 136 V 58 H 323 V 59.8 A 36 36 0 0 1 376 92 V 136 H 356 V 92 A 16 16 0 0 0 324 92 V 136 Z"
          />
          <path fill="currentColor" d="M 394 58 H 414 V 136 H 394 Z" />
          <path
            fill="currentColor"
            d="M 404 25 A 11 11 0 1 1 403.9 25 Z"
          />
          <path
            fill="currentColor"
            fillRule="evenodd"
            d="M 436 24 H 486 A 30 30 0 0 1 505.2 77 A 32 32 0 0 1 488 136 H 436 Z M 456 41 H 485 A 13 13 0 0 1 485 67 H 456 Z M 456 86 H 487 A 16 16 0 0 1 487 118 H 456 Z"
          />
          <path fill="currentColor" d="M 538 58 H 558 V 136 H 538 Z" />
          <path
            fill="currentColor"
            d="M 548 25 A 11 11 0 1 1 547.9 25 Z"
          />
          <path
            fill="currentColor"
            fillRule="evenodd"
            d="M 634 24 H 654 V 136 H 635 V 131.8 A 41 41 0 1 1 634 60.2 Z M 614 75 A 21 21 0 1 1 613.9 75 Z"
          />
        </g>
      </svg>
    );
  }

  if (variant === "stacked") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 682 404"
        aria-hidden="true"
        focusable="false"
        className={svgClasses}
      >
        <g transform="translate(213 0)">
          <SymbolPaths />
        </g>
        <g>
          <path
            fill="currentColor"
            fillRule="evenodd"
            d="M 86 262 A 58 58 0 1 1 85.9 262 Z M 86 282 A 38 38 0 1 1 85.9 282 Z"
          />
          <path
            fill="currentColor"
            d="M 162 376 V 298 H 181 V 299.8 A 36 36 0 0 1 224 307.1 A 36 36 0 0 1 286 332 V 376 H 266 V 332 A 16 16 0 0 0 234 332 V 376 H 214 V 332 A 16 16 0 0 0 182 332 V 376 Z"
          />
          <path
            fill="currentColor"
            d="M 304 376 V 298 H 323 V 299.8 A 36 36 0 0 1 376 332 V 376 H 356 V 332 A 16 16 0 0 0 324 332 V 376 Z"
          />
          <path fill="currentColor" d="M 394 298 H 414 V 376 H 394 Z" />
          <path
            fill="currentColor"
            d="M 404 265 A 11 11 0 1 1 403.9 265 Z"
          />
          <path
            fill="currentColor"
            fillRule="evenodd"
            d="M 436 264 H 486 A 30 30 0 0 1 505.2 317 A 32 32 0 0 1 488 376 H 436 Z M 456 281 H 485 A 13 13 0 0 1 485 307 H 456 Z M 456 326 H 487 A 16 16 0 0 1 487 358 H 456 Z"
          />
          <path fill="currentColor" d="M 538 298 H 558 V 376 H 538 Z" />
          <path
            fill="currentColor"
            d="M 548 265 A 11 11 0 1 1 547.9 265 Z"
          />
          <path
            fill="currentColor"
            fillRule="evenodd"
            d="M 634 264 H 654 V 376 H 635 V 371.8 A 41 41 0 1 1 634 300.2 Z M 614 315 A 21 21 0 1 1 613.9 315 Z"
          />
        </g>
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 940 256"
      aria-hidden="true"
      focusable="false"
      className={svgClasses}
    >
      <g>
        <SymbolPaths />
      </g>
      <g>
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M 344 70 A 58 58 0 1 1 343.9 70 Z M 344 90 A 38 38 0 1 1 343.9 90 Z"
        />
        <path
          fill="currentColor"
          d="M 420 184 V 106 H 439 V 107.8 A 36 36 0 0 1 482 115.1 A 36 36 0 0 1 544 140 V 184 H 524 V 140 A 16 16 0 0 0 492 140 V 184 H 472 V 140 A 16 16 0 0 0 440 140 V 184 Z"
        />
        <path
          fill="currentColor"
          d="M 562 184 V 106 H 581 V 107.8 A 36 36 0 0 1 634 140 V 184 H 614 V 140 A 16 16 0 0 0 582 140 V 184 Z"
        />
        <path fill="currentColor" d="M 652 106 H 672 V 184 H 652 Z" />
        <path
          fill="currentColor"
          d="M 662 73 A 11 11 0 1 1 661.9 73 Z"
        />
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M 694 72 H 744 A 30 30 0 0 1 763.2 125 A 32 32 0 0 1 746 184 H 694 Z M 714 89 H 743 A 13 13 0 0 1 743 115 H 714 Z M 714 134 H 745 A 16 16 0 0 1 745 166 H 714 Z"
        />
        <path fill="currentColor" d="M 796 106 H 816 V 184 H 796 Z" />
        <path
          fill="currentColor"
          d="M 806 73 A 11 11 0 1 1 805.9 73 Z"
        />
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M 892 72 H 912 V 184 H 893 V 179.8 A 41 41 0 1 1 892 108.2 Z M 872 123 A 21 21 0 1 1 871.9 123 Z"
        />
      </g>
    </svg>
  );
}

export function Logo({
  href = "/",
  variant = "horizontal",
  tone = "brand",
  className,
  svgClassName,
}: LogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center select-none rounded-md focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
        TONE_CLASS[tone],
        className
      )}
      aria-label="OmniBid Trang chủ"
    >
      <LogoGraphic variant={variant} tone={tone} className={svgClassName} />
    </Link>
  );
}
