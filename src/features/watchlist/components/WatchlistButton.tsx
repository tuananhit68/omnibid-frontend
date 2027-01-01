"use client";

import type { MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { cn } from "@/lib/cn";
import { useSession } from "@/lib/auth/session";
import { getErrorMessage } from "@/lib/errors";
import { useToast } from "@/components/ui/Toast";
import { AuctionStatus } from "@/types/enums";
import { useToggleWatchlist } from "../hooks";

export interface WatchlistButtonProps {
  auctionId: number;
  status: AuctionStatus;
  isWatching?: boolean;
  watchCount?: number;
  isSeller?: boolean;
  variant?: "icon" | "button";
  className?: string;
}

export function WatchlistButton({
  auctionId,
  status,
  isWatching = false,
  watchCount,
  isSeller = false,
  variant = "icon",
  className,
}: WatchlistButtonProps) {
  const router = useRouter();
  const { isAuthenticated, isAdmin, ready } = useSession();
  const toast = useToast();
  const toggleMutation = useToggleWatchlist();

  const isWatchable =
    status === AuctionStatus.ACTIVE || status === AuctionStatus.SCHEDULED;

  if (!isWatchable || (ready && isAdmin)) {
    return null;
  }

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!ready) return;

    if (!isAuthenticated) {
      const redirect =
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : `/auctions/${auctionId}`;
      router.push(`/login?redirect=${encodeURIComponent(redirect)}`);
      return;
    }

    if (isSeller) {
      toast.error(
        getErrorMessage("SELF_WATCH_NOT_ALLOWED"),
        "Không thể theo dõi"
      );
      return;
    }

    if (toggleMutation.isPending) return;

    toggleMutation.mutate({
      auctionId,
      currentlyWatching: isWatching,
    });
  };

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={toggleMutation.isPending}
        aria-pressed={isWatching}
        aria-label={isWatching ? "Bỏ theo dõi phiên này" : "Theo dõi phiên này"}
        className={cn(
          "inline-flex min-h-11 md:min-h-10 items-center justify-center gap-2 rounded-lg border px-3.5 text-small font-medium transition-colors focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 disabled:opacity-60",
          isWatching
            ? "border-danger-border bg-danger-bg text-danger hover:bg-danger-bg/80"
            : "border-border-brand bg-surface text-text hover:bg-surface-subtle",
          className
        )}
      >
        <Heart
          className={cn(
            "size-4 shrink-0",
            isWatching ? "fill-danger text-danger" : "text-text-secondary"
          )}
          aria-hidden="true"
        />
        <span>{isWatching ? "Đang theo dõi" : "Theo dõi phiên"}</span>
        {watchCount !== undefined && (
          <span className="text-caption tabular text-text-tertiary">
            ({watchCount})
          </span>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={toggleMutation.isPending}
      aria-pressed={isWatching}
      aria-label={isWatching ? "Bỏ theo dõi phiên đấu giá" : "Theo dõi phiên đấu giá"}
      title={isWatching ? "Bỏ theo dõi" : "Theo dõi phiên"}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-full border border-border-brand bg-surface/95 shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 disabled:opacity-60",
        isWatching
          ? "text-danger hover:bg-danger-bg"
          : "text-text-secondary hover:bg-surface-subtle hover:text-danger",
        className
      )}
    >
      <Heart
        className={cn("size-4", isWatching && "fill-danger text-danger")}
        aria-hidden="true"
      />
    </button>
  );
}
