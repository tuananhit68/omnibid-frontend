import { Award, ShieldCheck, Store } from "lucide-react";
import { cn } from "@/lib/cn";
import { SELLER_TIER_META, SellerTier } from "@/types/enums";

export interface SellerTierBadgeProps {
  tier?: SellerTier | null;
  size?: "sm" | "md";
  className?: string;
}

const TIER_STYLES: Record<SellerTier, string> = {
  [SellerTier.TOP_RATED]:
    "bg-warning-bg text-warning-strong border-warning-border",
  [SellerTier.TRUSTED]: "bg-info-bg text-info border-info-border",
  [SellerTier.NEW]: "bg-neutral-bg text-neutral border-border",
};

export function SellerTierBadge({
  tier,
  size = "md",
  className,
}: SellerTierBadgeProps) {
  const resolvedTier: SellerTier =
    tier && tier in SELLER_TIER_META ? tier : SellerTier.NEW;
  const meta = SELLER_TIER_META[resolvedTier];
  const iconClass = size === "sm" ? "size-3 shrink-0" : "size-3.5 shrink-0";

  const renderIcon = () => {
    switch (resolvedTier) {
      case SellerTier.TOP_RATED:
        return <Award className={iconClass} aria-hidden="true" />;
      case SellerTier.TRUSTED:
        return <ShieldCheck className={iconClass} aria-hidden="true" />;
      case SellerTier.NEW:
      default:
        return <Store className={iconClass} aria-hidden="true" />;
    }
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border font-medium whitespace-nowrap select-none",
        size === "sm" ? "h-5 px-2 text-caption" : "h-6.5 px-2.5 text-label",
        TIER_STYLES[resolvedTier],
        className
      )}
    >
      {renderIcon()}
      <span>{meta.label}</span>
    </span>
  );
}
