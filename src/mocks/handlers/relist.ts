import type { AuctionDetail } from "@/lib/api/contract";
import { dayjs, VIETNAM_TIMEZONE } from "@/lib/format";
import {
  AuctionStatus,
  OrderStatus,
  ProductStatus,
  UserRole,
} from "@/types/enums";
import { requireMockAuth } from "../auth";
import { getMockDb, mockNowIso, mockNowMs, persistMockDb } from "../db";
import { mockError } from "../errors";
import { handleGetAuctionDetail } from "./auctions";

export function handleRelistAuction(
  sourceAuctionId: number,
  authHeader: string | undefined,
  body: Record<string, unknown>
): AuctionDetail {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const db = getMockDb();

  const source = db.auctions.find((a) => a.id === sourceAuctionId);
  if (!source) {
    throw mockError("NOT_FOUND", "Không tìm thấy phiên đấu giá nguồn");
  }
  if (source.sellerId !== user.id) {
    throw mockError("FORBIDDEN");
  }

  const product = db.products.find((p) => p.id === source.productId);
  if (!product || product.status === ProductStatus.HIDDEN) {
    throw mockError("NOT_FOUND", "Không tìm thấy sản phẩm của phiên");
  }

  const order = db.orders.find((o) => o.auctionId === source.id);
  const statusAllowsRelist =
    source.status === AuctionStatus.UNSOLD ||
    source.status === AuctionStatus.CANCELLED ||
    (source.status === AuctionStatus.ENDED &&
      order !== undefined &&
      (order.status === OrderStatus.EXPIRED ||
        order.status === OrderStatus.CANCELLED));

  if (!statusAllowsRelist || product.status !== ProductStatus.AVAILABLE) {
    throw mockError("AUCTION_NOT_RELISTABLE");
  }

  const startPrice =
    typeof body.startingPrice === "number" && body.startingPrice > 0
      ? Math.floor(body.startingPrice)
      : source.startPrice;
  const bidIncrement =
    typeof body.bidIncrement === "number" && body.bidIncrement > 0
      ? Math.floor(body.bidIncrement)
      : source.bidIncrement;
  const reservePrice =
    body.reservePrice !== undefined
      ? typeof body.reservePrice === "number" && body.reservePrice > 0
        ? Math.floor(body.reservePrice)
        : null
      : source.reservePrice;

  if (reservePrice !== null && reservePrice < startPrice) {
    throw mockError(
      "VALIDATION_ERROR",
      "Giá sàn không được nhỏ hơn giá khởi điểm"
    );
  }

  const nowMs = mockNowMs();
  const startTime =
    typeof body.startTime === "string" && body.startTime.trim()
      ? body.startTime.trim()
      : dayjs(nowMs + 15 * 60_000).tz(VIETNAM_TIMEZONE).format();
  const endTime =
    typeof body.endTime === "string" && body.endTime.trim()
      ? body.endTime.trim()
      : dayjs(Date.parse(startTime) + 24 * 60 * 60_000)
          .tz(VIETNAM_TIMEZONE)
          .format();

  if (Date.parse(endTime) <= Date.parse(startTime)) {
    throw mockError(
      "VALIDATION_ERROR",
      "Thời gian kết thúc phải lớn hơn thời gian bắt đầu"
    );
  }

  const newId = db.nextIds.auction++;
  const createdAt = mockNowIso();
  db.auctions.push({
    id: newId,
    productId: source.productId,
    sellerId: user.id,
    status: AuctionStatus.SCHEDULED,
    startPrice,
    bidIncrement,
    reservePrice,
    currentPrice: startPrice,
    bidCount: 0,
    highestBidderId: null,
    winnerId: null,
    finalPrice: null,
    startTime,
    endTime,
    originalEndTime: endTime,
    extensionCount: 0,
    closedAt: null,
    cancelReason: null,
    createdAt,
  });
  product.status = ProductStatus.IN_AUCTION;
  persistMockDb();

  const detail = handleGetAuctionDetail(newId, authHeader);
  return {
    ...detail,
    relistedFromAuctionId: sourceAuctionId,
  };
}
