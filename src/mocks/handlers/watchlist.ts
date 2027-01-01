import type {
  AuctionSummary,
  Page,
  WatchlistToggleResponse,
} from "@/lib/api/contract";
import { AuctionStatus, ProductStatus, UserRole } from "@/types/enums";
import { requireMockAuth } from "../auth";
import { getMockDb } from "../db";
import { mockError } from "../errors";
import { paginate } from "./categories";
import { toAuctionSummary } from "./auctions";

// userId -> Set<auctionId>
const WATCHED_BY_USER = new Map<number, Set<number>>([
  [3, new Set([1, 2, 4])],
  [4, new Set([1, 3])],
]);

export function getMockWatchSummary(
  auctionId: number,
  viewerId?: number | null
): { watchCount: number; isWatching: boolean } {
  let watchCount = 0;
  let isWatching = false;
  for (const [uid, set] of WATCHED_BY_USER.entries()) {
    if (set.has(auctionId)) {
      watchCount += 1;
      if (viewerId && uid === viewerId) {
        isWatching = true;
      }
    }
  }
  return { watchCount, isWatching };
}

export function handleWatchAuction(
  auctionId: number,
  authHeader: string | undefined
): WatchlistToggleResponse {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const db = getMockDb();
  const auction = db.auctions.find((a) => a.id === auctionId);
  if (!auction) throw mockError("NOT_FOUND", "Không tìm thấy phiên đấu giá");

  const product = db.products.find((p) => p.id === auction.productId);
  if (!product || product.status === ProductStatus.HIDDEN) {
    throw mockError("NOT_FOUND", "Không tìm thấy phiên đấu giá");
  }

  if (auction.sellerId === user.id) {
    throw mockError("SELF_WATCH_NOT_ALLOWED");
  }

  if (
    auction.status !== AuctionStatus.ACTIVE &&
    auction.status !== AuctionStatus.SCHEDULED
  ) {
    throw mockError("AUCTION_NOT_WATCHABLE");
  }

  const userSet = WATCHED_BY_USER.get(user.id) ?? new Set<number>();
  userSet.add(auctionId);
  WATCHED_BY_USER.set(user.id, userSet);

  const summary = getMockWatchSummary(auctionId, user.id);
  return {
    auctionId,
    isWatching: summary.isWatching,
    watchCount: summary.watchCount,
  };
}

export function handleUnwatchAuction(
  auctionId: number,
  authHeader: string | undefined
): WatchlistToggleResponse {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const db = getMockDb();
  const auction = db.auctions.find((a) => a.id === auctionId);
  if (!auction) throw mockError("NOT_FOUND", "Không tìm thấy phiên đấu giá");

  const userSet = WATCHED_BY_USER.get(user.id);
  userSet?.delete(auctionId);

  const summary = getMockWatchSummary(auctionId, user.id);
  return {
    auctionId,
    isWatching: false,
    watchCount: summary.watchCount,
  };
}

export function handleGetMyWatchlist(
  authHeader: string | undefined,
  params: URLSearchParams
): Page<AuctionSummary> {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const db = getMockDb();
  const page = Number(params.get("page") ?? "0");
  const size = Number(params.get("size") ?? "12");
  const watchedIds = WATCHED_BY_USER.get(user.id) ?? new Set<number>();

  const rank = (s: AuctionStatus) =>
    s === AuctionStatus.ACTIVE ? 0 : s === AuctionStatus.SCHEDULED ? 1 : 2;

  const list = db.auctions
    .filter((a) => {
      if (!watchedIds.has(a.id)) return false;
      const product = db.products.find((p) => p.id === a.productId);
      return Boolean(product && product.status !== ProductStatus.HIDDEN);
    })
    .sort((a, b) => {
      const diff = rank(a.status) - rank(b.status);
      if (diff !== 0) return diff;
      return Date.parse(a.endTime) - Date.parse(b.endTime);
    })
    .map((a) => toAuctionSummary(a, user.id));

  return paginate(list, page, size);
}
