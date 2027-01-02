"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Lấy 1–2 chữ cái đầu từ tên người dùng để hiển thị avatar khi không có ảnh.
 * Không bao giờ trả về "#".
 */
export function getAvatarInitials(
  name?: string | null,
  fallback = "ND"
): string {
  const cleaned = (name ?? "").trim();
  if (!cleaned) return fallback;

  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return fallback;

  const firstLetter = (word: string): string => {
    const match = word.match(/[\p{L}\p{N}]/u);
    return match ? match[0].toUpperCase() : "";
  };

  if (words.length === 1) {
    const chars = Array.from(words[0]).filter((c) => /[\p{L}\p{N}]/u.test(c));
    if (chars.length === 0) return fallback;
    return chars.slice(0, 2).join("").toUpperCase();
  }

  const first = firstLetter(words[0]);
  const last = firstLetter(words[words.length - 1]);
  const combined = `${first}${last}`.trim();
  return combined || fallback;
}

export interface ChatAvatarProps {
  src?: string | null;
  name?: string | null;
  fallback?: string;
  size?: "sm" | "md" | "lg" | "full";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ChatAvatarProps["size"]>, string> = {
  sm: "size-8 text-caption",
  md: "size-10 text-small",
  lg: "size-11 text-small",
  full: "size-full text-small",
};

export function ChatAvatar({
  src,
  name,
  fallback = "ND",
  size = "sm",
  className,
}: ChatAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const validSrc = src && src.trim() && failedSrc !== src ? src.trim() : null;
  const initials = getAvatarInitials(name, fallback);

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-50 font-semibold text-primary-700 select-none",
        SIZE_CLASSES[size],
        className
      )}
    >
      {validSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={validSrc}
          alt={name?.trim() || "Ảnh đại diện"}
          onError={() => setFailedSrc(validSrc)}
          className="size-full object-cover rounded-full"
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  );
}
