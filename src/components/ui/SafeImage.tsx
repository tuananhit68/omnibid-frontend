"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SafeImageProps {
  src?: string | null;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
  fallbackClassName?: string;
  iconClassName?: string;
  fallbackLabel?: string;
  unoptimized?: boolean;
}

function shouldUnoptimize(src: string): boolean {
  if (src.startsWith("/")) return false;
  if (src.startsWith("data:") || src.startsWith("blob:")) return true;
  try {
    const parsed = new URL(src);
    return parsed.hostname !== "res.cloudinary.com";
  } catch {
    return true;
  }
}

export function SafeImage({
  src,
  alt,
  fill = false,
  width,
  height,
  sizes,
  priority = false,
  className,
  fallbackClassName,
  iconClassName,
  fallbackLabel,
  unoptimized,
}: SafeImageProps) {
  const [erroredSrc, setErroredSrc] = useState<string | null>(null);
  const trimmedSrc = src?.trim() || null;
  const hasError = !trimmedSrc || erroredSrc === trimmedSrc;

  if (hasError) {
    return (
      <div
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : "true"}
        className={cn(
          "flex flex-col items-center justify-center gap-1 overflow-hidden bg-surface-subtle text-text-tertiary select-none",
          fill ? "absolute inset-0 size-full" : "size-full",
          fallbackClassName
        )}
      >
        <ImageOff
          className={cn("size-6 shrink-0", iconClassName)}
          aria-hidden="true"
        />
        {fallbackLabel && (
          <span className="max-w-full truncate px-2 text-caption">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  const isUnoptimized = unoptimized ?? shouldUnoptimize(trimmedSrc);

  return (
    <Image
      src={trimmedSrc}
      alt={alt}
      fill={fill}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      sizes={sizes}
      priority={priority}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      unoptimized={isUnoptimized}
      onError={() => setErroredSrc(trimmedSrc)}
      className={cn("object-cover", className)}
    />
  );
}
