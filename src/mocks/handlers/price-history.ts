import type {
  PriceHistoryPoint,
  PriceHistoryResponse,
} from "@/lib/api/contract";
import { ProductStatus, UserRole } from "@/types/enums";
import { resolveOptionalUser } from "../auth";
import { getMockDb, maskBidderName } from "../db";
import { mockError } from "../errors";

export function handleGetAuctionPriceHistory(
  auctionId: number,
  authHeader?: string
): PriceHistoryResponse {
  const db = getMockDb();
  const viewer = resolveOptionalUser(authHeader);
  const auction = db.auctions.find((a) => a.id === auctionId);
  if (!auction) {
    throw mockError("NOT_FOUND", "Không tìm thấy phiên đấu giá");
  }

  const product = db.products.find((p) => p.id === auction.productId);
  if (
    !product ||
    (product.status === ProductStatus.HIDDEN && viewer?.role !== UserRole.ADMIN)
  ) {
    throw mockError("NOT_FOUND", "Không tìm thấy phiên đấu giá");
  }

  const sortedBids = db.bids
    .filter((b) => b.auctionId === auctionId)
    .sort((a, b) => {
      const diff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
      return diff !== 0 ? diff : a.id - b.id;
    });

  const points: PriceHistoryPoint[] = [
    {
      seq: 0,
      amount: auction.startPrice,
      delta: 0,
      createdAt: auction.startTime,
      isAuto: false,
      maskedBidder: null,
    },
  ];

  let prevAmount = auction.startPrice;
  sortedBids.forEach((bid, idx) => {
    const bidder = db.users.find((u) => u.id === bid.bidderId);
    points.push({
      seq: idx + 1,
      amount: bid.amount,
      delta: Math.max(0, bid.amount - prevAmount),
      createdAt: bid.createdAt,
      isAuto: Boolean(bid.isAuto),
      maskedBidder: maskBidderName(bidder?.fullName ?? "Người dùng"),
    });
    prevAmount = bid.amount;
  });

  return {
    auctionId: auction.id,
    startingPrice: auction.startPrice,
    currentPrice: auction.currentPrice,
    startTime: auction.startTime,
    originalEndTime: auction.originalEndTime ?? auction.endTime,
    endTime: auction.endTime,
    extensionCount: auction.extensionCount ?? 0,
    totalBidCount: sortedBids.length,
    sampled: false,
    points,
  };
}
