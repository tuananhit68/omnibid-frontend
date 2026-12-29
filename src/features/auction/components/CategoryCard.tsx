import Link from "next/link";
import { cn } from "@/lib/cn";
import {
  CategoryIcon,
  getCategoryIconToneClass,
} from "@/components/ui/CategoryIcon";
import type { Category } from "../types";

export interface CategoryCardProps {
  category: Category;
}

export function CategoryCard({ category }: CategoryCardProps) {
  const iconKey = category.icon || category.slug;
  const activeCount = category.activeAuctionCount ?? 0;

  return (
    <Link
      href={`/auctions?categoryId=${category.id}`}
      className="group flex flex-col items-center justify-center gap-2 rounded-xl border border-border-brand bg-surface px-3 py-4 text-center transition-colors hover:border-primary-600 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-focus"
    >
      <span
        className={cn(
          "flex size-11 items-center justify-center rounded-lg transition-colors group-hover:bg-surface",
          getCategoryIconToneClass(iconKey)
        )}
      >
        <CategoryIcon name={iconKey} className="size-5" />
      </span>
      <span className="text-small font-medium text-text line-clamp-2 leading-snug text-center">
        {category.name}
      </span>
      {activeCount > 0 && (
        <span className="inline-flex items-center rounded-full bg-surface-subtle px-2 py-0.5 text-caption font-medium text-text-secondary tabular group-hover:bg-surface">
          {activeCount} phiên
        </span>
      )}
    </Link>
  );
}
