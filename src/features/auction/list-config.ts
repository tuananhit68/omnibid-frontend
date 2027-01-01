import { dayjs, toBackendDateTimeString } from "@/lib/format";
import type { AuctionSortOption } from "./types";
import type { EndingInOption } from "./components/FilterPanel";

export const AUCTION_LIST_PAGE_SIZE = 12;

export const ALLOWED_AUCTION_LIST_SORTS: AuctionSortOption[] = [
  "endTime,asc",
  "createdAt,desc",
  "currentPrice,asc",
  "currentPrice,desc",
  "sellerRating,desc",
];

export const AUCTION_LIST_SORT_OPTIONS: Array<{
  value: AuctionSortOption;
  label: string;
}> = [
  { value: "endTime,asc", label: "Sắp kết thúc" },
  { value: "createdAt,desc", label: "Mới nhất" },
  { value: "currentPrice,asc", label: "Giá tăng" },
  { value: "currentPrice,desc", label: "Giá giảm" },
  { value: "sellerRating,desc", label: "Uy tín người bán cao nhất" },
];

export function normalizeAuctionListSort(
  raw: string | null
): AuctionSortOption {
  if (raw && (ALLOWED_AUCTION_LIST_SORTS as string[]).includes(raw)) {
    return raw as AuctionSortOption;
  }
  return "endTime,asc";
}

export function normalizeAuctionEndingIn(raw: string | null): EndingInOption {
  if (raw === "1h" || raw === "24h" || raw === "7d") {
    return raw;
  }
  return "";
}

export function computeAuctionEndBefore(
  endingIn: EndingInOption
): string | undefined {
  if (!endingIn) return undefined;
  const now = dayjs();
  if (endingIn === "1h") return toBackendDateTimeString(now.add(1, "hour"));
  if (endingIn === "24h") return toBackendDateTimeString(now.add(24, "hour"));
  if (endingIn === "7d") return toBackendDateTimeString(now.add(7, "day"));
  return undefined;
}
