import {
  BookOpen,
  Camera,
  Car,
  Dumbbell,
  Gamepad2,
  Gem,
  Headphones,
  Home,
  Landmark,
  Laptop,
  Music,
  Package,
  Palette,
  Shapes,
  Shirt,
  Smartphone,
  Tag,
  Trophy,
  Watch,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";

export const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  smartphone: Smartphone,
  watch: Watch,
  landmark: Landmark,
  headphones: Headphones,
  shirt: Shirt,
  home: Home,
  car: Car,
  dumbbell: Dumbbell,
  "book-open": BookOpen,
  shapes: Shapes,
  camera: Camera,
  gem: Gem,
  laptop: Laptop,
  palette: Palette,
  trophy: Trophy,
  "gamepad-2": Gamepad2,
  music: Music,
  package: Package,
  tag: Tag,
};

export const ALLOWED_CATEGORY_ICONS = Object.keys(CATEGORY_ICON_MAP);

const CATEGORY_TONE_MAP: Record<string, string> = {
  smartphone: "bg-primary-50 text-primary-600",
  watch: "bg-warning-bg text-warning-strong",
  landmark: "bg-warning-bg text-warning-strong",
  headphones: "bg-info-bg text-info",
  shirt: "bg-danger-bg text-danger",
  home: "bg-success-bg text-success-strong",
  car: "bg-primary-50 text-primary-700",
  dumbbell: "bg-success-bg text-success-strong",
  "book-open": "bg-info-bg text-info",
  shapes: "bg-surface-muted text-text-secondary",
  khac: "bg-surface-muted text-text-secondary",
};

export function getCategoryIconToneClass(iconOrSlug?: string | null): string {
  const key = (iconOrSlug ?? "").trim().toLowerCase();
  return CATEGORY_TONE_MAP[key] ?? "bg-primary-50 text-primary-600";
}

export interface CategoryIconProps {
  name?: string | null;
  className?: string;
}

export function CategoryIcon({ name, className }: CategoryIconProps) {
  const normalized = (name ?? "").trim().toLowerCase();
  const Icon =
    CATEGORY_ICON_MAP[normalized] ?? (normalized === "khac" ? Shapes : Tag);
  return <Icon className={cn("size-5 shrink-0", className)} aria-hidden="true" />;
}
