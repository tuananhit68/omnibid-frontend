import type {
  AuctionDetail,
  AuctionSummary,
  AutoBid,
  BidHistoryItem,
  MyAuctionItem,
  MyBidItem,
  Page,
  PlaceBidResponse,
  RecommendedAuctionResponse,
} from "@/lib/api/contract";
import {
  AuctionStatus,
  AutoBidStatus,
  NotificationType,
  ProductStatus,
  UserRole,
} from "@/types/enums";
import { dayjs, VIETNAM_TIMEZONE } from "@/lib/format";
import { requireMockAuth, resolveOptionalUser } from "../auth";
import { getMockDb, maskBidderName, mockNowIso, mockNowMs, persistMockDb } from "../db";
import { mockError } from "../errors";
import {
  computeMinNextBid,
  computeReserveStatus,
  type MockAuction,
  type MockAutoBid,
} from "../seed";
import { publishAuctionEvent } from "../ws-bus";
import { paginate } from "./categories";
import { getMockShopMetadataForSeller } from "./shops";
import { getMockWatchSummary } from "./watchlist";

const ALLOWED_AUCTION_SORTS = new Set([
  "endTime,asc",
  "createdAt,desc",
  "currentPrice,asc",
  "currentPrice,desc",
  "sellerRating,desc",
]);

export function toAuctionSummary(
  auction: MockAuction,
  viewerId?: number | null
): AuctionSummary {
  const db = getMockDb();
  const product = db.products.find((p) => p.id === auction.productId);
  const category = db.categories.find((c) => c.id === product?.categoryId);
  const primaryImage =
    product?.images.find((i) => i.isPrimary)?.imageUrl ??
    product?.images[0]?.imageUrl ??
    null;
  const shopMeta = getMockShopMetadataForSeller(auction.sellerId);
  const watchMeta = getMockWatchSummary(auction.id, viewerId);

  return {
    id: auction.id,
    productId: auction.productId,
    title: product?.title ?? `Phiên #${auction.id}`,
    primaryImageUrl: primaryImage,
    categoryId: category?.id ?? product?.categoryId ?? 0,
    categoryName: category?.name ?? "Khác",
    customCategoryName: product?.customCategoryName ?? null,
    status: auction.status,
    startPrice: auction.startPrice,
    currentPrice: auction.currentPrice,
    minNextBid: computeMinNextBid(auction),
    bidCount: auction.bidCount,
    reserveStatus: computeReserveStatus(
      auction.reservePrice,
      auction.currentPrice,
      auction.bidCount
    ),
    startTime: auction.startTime,
    endTime: auction.endTime,
    createdAt: auction.createdAt,
    ...shopMeta,
    ...watchMeta,
  };
}

export function handleTrackAuctionView(
  auctionId: number,
  authHeader?: string
): { tracked: boolean } {
  const user = resolveOptionalUser(authHeader);
  if (!user) return { tracked: false };

  const db = getMockDb();
  const auction = db.auctions.find((a) => a.id === auctionId);
  if (!auction) return { tracked: false };
  const product = db.products.find((p) => p.id === auction.productId);
  if (!product) return { tracked: false };

  db.viewedCategoriesByUser = db.viewedCategoriesByUser ?? {};
  const key = String(user.id);
  const counts = db.viewedCategoriesByUser[key] ?? {};
  counts[product.categoryId] = (counts[product.categoryId] ?? 0) + 1;
  db.viewedCategoriesByUser[key] = counts;
  persistMockDb();
  return { tracked: true };
}

export function handleGetRecommendedAuctions(
  authHeader: string | undefined,
  params: URLSearchParams
): RecommendedAuctionResponse {
  const user = resolveOptionalUser(authHeader);
  const db = getMockDb();
  const limit = Math.min(Math.max(Number(params.get("limit") ?? "8") || 8, 1), 20);
  const seed = Number(params.get("seed") ?? "0") || 0;

  const activePool = db.auctions.filter((a) => {
    if (a.status !== AuctionStatus.ACTIVE && a.status !== AuctionStatus.SCHEDULED) {
      return false;
    }
    const product = db.products.find((p) => p.id === a.productId);
    if (!product || product.status === ProductStatus.HIDDEN) return false;
    if (user && a.sellerId === user.id) return false;
    return true;
  });

  const viewCounts = user
    ? (db.viewedCategoriesByUser?.[String(user.id)] ?? {})
    : {};
  const userBidCategoryCounts: Record<number, number> = {};
  if (user) {
    for (const bid of db.bids) {
      if (bid.bidderId !== user.id) continue;
      const auc = db.auctions.find((a) => a.id === bid.auctionId);
      const prod = auc ? db.products.find((p) => p.id === auc.productId) : null;
      if (prod) {
        userBidCategoryCounts[prod.categoryId] =
          (userBidCategoryCounts[prod.categoryId] ?? 0) + 2;
      }
    }
  }

  const affinity: Record<number, number> = { ...viewCounts };
  for (const [catIdStr, score] of Object.entries(userBidCategoryCounts)) {
    const cid = Number(catIdStr);
    affinity[cid] = (affinity[cid] ?? 0) + score;
  }

  const hasSignals = Object.keys(affinity).length > 0;
  const mode = user && hasSignals ? "PERSONALIZED" : "RANDOM";

  const scored = activePool.map((auction, idx) => {
    const summary = toAuctionSummary(auction, user?.id);
    const catScore = affinity[summary.categoryId] ?? 0;
    const pseudoRand = ((auction.id * 31 + seed * 17 + idx * 13) % 100) / 100;
    const totalScore = mode === "PERSONALIZED" ? catScore * 10 + pseudoRand : pseudoRand;
    const reasonLabel =
      mode === "PERSONALIZED" && catScore > 0
        ? `Vì bạn quan tâm ${summary.categoryName}`
        : null;
    return {
      ...summary,
      reasonCode: mode === "PERSONALIZED" && catScore > 0 ? "CATEGORY_AFFINITY" : "RANDOM_DISCOVERY",
      reasonLabel,
      score: Number(totalScore.toFixed(2)),
    };
  });

  scored.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  return {
    mode,
    items: scored.slice(0, limit),
  };
}

export function handleGetAuctions(
  params: URLSearchParams,
  authHeader?: string
): Page<AuctionSummary> {
  const db = getMockDb();
  const viewer = resolveOptionalUser(authHeader);
  const keyword = (params.get("keyword") ?? "").trim().toLowerCase();
  const categoryIdParam = params.get("categoryId");
  const minPriceParam = params.get("minPrice");
  const maxPriceParam = params.get("maxPrice");
  const statusParam = params.get("status");
  const endBeforeParam = params.get("endBefore");
  const sort = params.get("sort") || "endTime,asc";
  const page = Number(params.get("page") ?? "0");
  const size = Number(params.get("size") ?? "12");

  if (!ALLOWED_AUCTION_SORTS.has(sort)) {
    throw mockError("VALIDATION_ERROR", "Tham số sắp xếp không hợp lệ", {
      fields: { sort: "Giá trị sort không nằm trong danh sách cho phép" },
    });
  }

  let list = db.auctions.filter((a) => {
    const product = db.products.find((p) => p.id === a.productId);
    if (!product || product.status === ProductStatus.HIDDEN) return false;

    if (
      keyword &&
      !product.title.toLowerCase().includes(keyword) &&
      !(product.customCategoryName ?? "").toLowerCase().includes(keyword)
    ) {
      return false;
    }
    if (categoryIdParam) {
      const targetCatId = Number(categoryIdParam);
      const allowedCatIds = new Set<number>([targetCatId]);
      for (const cat of db.categories) {
        if (cat.parentId === targetCatId) {
          allowedCatIds.add(cat.id);
        }
      }
      if (!allowedCatIds.has(product.categoryId)) {
        return false;
      }
    }
    if (minPriceParam && a.currentPrice < Number(minPriceParam)) {
      return false;
    }
    if (maxPriceParam && a.currentPrice > Number(maxPriceParam)) {
      return false;
    }
    if (statusParam) {
      if (a.status !== statusParam) return false;
    } else if (
      a.status !== AuctionStatus.ACTIVE &&
      a.status !== AuctionStatus.SCHEDULED
    ) {
      return false;
    }
    if (endBeforeParam) {
      const endBeforeMs = Date.parse(endBeforeParam);
      if (!Number.isNaN(endBeforeMs) && Date.parse(a.endTime) > endBeforeMs) {
        return false;
      }
    }
    return true;
  });

  const statusPriority = (s: AuctionStatus): number => {
    if (s === AuctionStatus.ACTIVE) return 0;
    if (s === AuctionStatus.SCHEDULED) return 1;
    return 2;
  };

  list = [...list].sort((a, b) => {
    if (!statusParam) {
      const diff = statusPriority(a.status) - statusPriority(b.status);
      if (diff !== 0) return diff;
    }
    switch (sort) {
      case "createdAt,desc":
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      case "currentPrice,asc":
        return a.currentPrice - b.currentPrice;
      case "currentPrice,desc":
        return b.currentPrice - a.currentPrice;
      case "sellerRating,desc": {
        const scoreA = getMockShopMetadataForSeller(a.sellerId).sellerWeightedScore;
        const scoreB = getMockShopMetadataForSeller(b.sellerId).sellerWeightedScore;
        return scoreB - scoreA;
      }
      case "endTime,asc":
      default:
        return Date.parse(a.endTime) - Date.parse(b.endTime);
    }
  });

  return paginate(
    list.map((a) => toAuctionSummary(a, viewer?.id)),
    page,
    size
  );
}

export function handleGetAuctionDetail(
  auctionId: number,
  authHeader?: string
): AuctionDetail {
  const db = getMockDb();
  const viewer = resolveOptionalUser(authHeader);
  const auction = db.auctions.find((a) => a.id === auctionId);
  if (!auction) throw mockError("NOT_FOUND");

  const product = db.products.find((p) => p.id === auction.productId);
  if (
    !product ||
    (product.status === ProductStatus.HIDDEN && viewer?.role !== UserRole.ADMIN)
  ) {
    throw mockError("NOT_FOUND");
  }

  const seller = db.users.find((u) => u.id === auction.sellerId);
  const highestUser = auction.highestBidderId
    ? db.users.find((u) => u.id === auction.highestBidderId)
    : null;
  const winner = auction.winnerId
    ? db.users.find((u) => u.id === auction.winnerId)
    : null;

  const viewerIsSeller = viewer?.id === auction.sellerId;
  const viewerIsLeading = viewer !== null && viewer.id === auction.highestBidderId;
  const order = db.orders.find((o) => o.auctionId === auction.id);
  const canSeeOrder =
    auction.status === AuctionStatus.ENDED &&
    viewer !== null &&
    (viewer.id === auction.sellerId || viewer.id === auction.winnerId);

  const summary = toAuctionSummary(auction, viewer?.id);

  const detail: AuctionDetail = {
    ...summary,
    description: product.description,
    condition: product.condition,
    images: product.images,
    bidIncrement: auction.bidIncrement,
    seller: {
      id: seller?.id ?? auction.sellerId,
      fullName: seller?.fullName ?? "Người bán",
    },
    highestBidderName: highestUser ? maskBidderName(highestUser.fullName) : null,
    viewerIsSeller,
    viewerIsLeading,
    winnerName: winner ? maskBidderName(winner.fullName) : null,
    finalPrice: auction.finalPrice,
    closedAt: auction.closedAt,
    cancelReason: auction.cancelReason,
    extensionCount: auction.extensionCount ?? 0,
    originalEndTime: auction.originalEndTime ?? auction.endTime,
  };

  if (viewerIsSeller) {
    detail.reservePrice = auction.reservePrice;
  }
  if (canSeeOrder) {
    detail.orderId = order?.id ?? null;
  }

  return detail;
}

export function handleGetAuctionBids(
  auctionId: number,
  params: URLSearchParams,
  authHeader?: string
): Page<BidHistoryItem> {
  const db = getMockDb();
  const viewer = resolveOptionalUser(authHeader);
  const auction = db.auctions.find((a) => a.id === auctionId);
  if (!auction) throw mockError("NOT_FOUND");

  const product = db.products.find((p) => p.id === auction.productId);
  if (
    !product ||
    (product.status === ProductStatus.HIDDEN && viewer?.role !== UserRole.ADMIN)
  ) {
    throw mockError("NOT_FOUND");
  }

  const page = Number(params.get("page") ?? "0");
  const size = Number(params.get("size") ?? "10");

  const bids = db.bids
    .filter((b) => b.auctionId === auctionId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map<BidHistoryItem>((b) => {
      const bidder = db.users.find((u) => u.id === b.bidderId);
      return {
        id: b.id,
        amount: b.amount,
        bidderName: maskBidderName(bidder?.fullName ?? "Người dùng"),
        createdAt: b.createdAt,
        isAuto: Boolean(b.isAuto),
      };
    });

  return paginate(bids, page, size);
}

/**
 * Đặt giá với một userId cụ thể (dùng cho cả POST /auctions/{id}/bids và /dev/mock).
 */
const ANTI_SNIPE_WINDOW_MS = 2 * 60_000;
const ANTI_SNIPE_EXTEND_MS = 2 * 60_000;

function toAutoBidDto(
  item: MockAutoBid,
  auction?: MockAuction,
  wasExtended = false
): AutoBid {
  const db = getMockDb();
  const lastAuto = db.bids
    .filter(
      (b) =>
        b.auctionId === item.auctionId &&
        b.bidderId === item.userId &&
        Boolean(b.isAuto)
    )
    .sort(
      (a, b) =>
        Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id
    )[0];

  return {
    id: item.id,
    auctionId: item.auctionId,
    maxAmount: item.maxAmount,
    status: item.status,
    active: item.status === AutoBidStatus.ACTIVE,
    leading: auction ? auction.highestBidderId === item.userId : false,
    currentPrice: auction?.currentPrice,
    minNextBid: auction ? computeMinNextBid(auction) : undefined,
    bidCount: auction?.bidCount,
    endTime: auction?.endTime ?? null,
    extensionCount: auction?.extensionCount ?? 0,
    wasExtended,
    lastAutoBidAmount: lastAuto?.amount ?? null,
    lastAutoBidAt: lastAuto?.createdAt ?? null,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

function resolveCompetingMockAutoBids(auctionId: number, depth = 0): void {
  if (depth >= 4) return;
  const db = getMockDb();
  const auction = db.auctions.find((a) => a.id === auctionId);
  if (!auction || auction.status !== AuctionStatus.ACTIVE) return;

  const autoBids = (db.autoBids ?? []).filter(
    (ab) => ab.auctionId === auctionId && ab.status === AutoBidStatus.ACTIVE
  );
  const minNext = computeMinNextBid(auction);

  // Đánh dấu OUTBID các auto-bid không còn đủ giá trần và không đang dẫn đầu
  for (const ab of autoBids) {
    if (ab.userId !== auction.highestBidderId && ab.maxAmount < minNext) {
      ab.status = AutoBidStatus.OUTBID;
      ab.updatedAt = mockNowIso();
    }
  }

  const eligible = autoBids
    .filter((ab) => ab.userId !== auction.highestBidderId && ab.maxAmount >= minNext)
    .sort((a, b) => b.maxAmount - a.maxAmount || Date.parse(a.createdAt) - Date.parse(b.createdAt));

  const best = eligible[0];
  if (!best) {
    persistMockDb();
    return;
  }

  placeMockBidAsUser(auctionId, best.userId, minNext, true, depth + 1);
}

export function placeMockBidAsUser(
  auctionId: number,
  bidderId: number,
  amount: number,
  isAuto = false,
  depth = 0
): PlaceBidResponse {
  const db = getMockDb();
  const auction = db.auctions.find((a) => a.id === auctionId);
  if (!auction) throw mockError("NOT_FOUND");

  const product = db.products.find((p) => p.id === auction.productId);
  if (!product || product.status === ProductStatus.HIDDEN) {
    throw mockError("NOT_FOUND");
  }

  const now = mockNowMs();
  const endMs = Date.parse(auction.endTime);
  if (auction.status !== AuctionStatus.ACTIVE || endMs <= now) {
    throw mockError("AUCTION_NOT_ACTIVE");
  }

  if (auction.sellerId === bidderId) {
    throw mockError("SELF_BID_NOT_ALLOWED");
  }

  if (auction.highestBidderId === bidderId) {
    throw mockError("ALREADY_LEADING");
  }

  if (!Number.isInteger(amount) || amount <= 0) {
    throw mockError("VALIDATION_ERROR", "Số tiền đặt giá phải là số nguyên dương", {
      fields: { amount: "Mức giá không hợp lệ" },
    });
  }

  const minNextBid = computeMinNextBid(auction);
  if (amount < minNextBid) {
    throw mockError("BID_TOO_LOW", "Mức giá đặt thấp hơn mức tối thiểu", {
      minNextBid,
    });
  }

  const previousHighestId = auction.highestBidderId;
  const nowIso = mockNowIso();
  const bidId = db.nextIds.bid++;

  db.bids.push({
    id: bidId,
    auctionId,
    bidderId,
    amount,
    isAuto,
    createdAt: nowIso,
  });

  auction.currentPrice = amount;
  auction.bidCount += 1;
  auction.highestBidderId = bidderId;

  // Anti-sniping: gia hạn +2 phút nếu đặt giá trong 2 phút cuối
  let wasExtended = false;
  if (endMs - now <= ANTI_SNIPE_WINDOW_MS) {
    if (!auction.originalEndTime) {
      auction.originalEndTime = auction.endTime;
    }
    auction.endTime = dayjs(endMs + ANTI_SNIPE_EXTEND_MS)
      .tz(VIETNAM_TIMEZONE)
      .format();
    auction.extensionCount = (auction.extensionCount ?? 0) + 1;
    wasExtended = true;
  }

  const newMinNextBid = computeMinNextBid(auction);
  const bidder = db.users.find((u) => u.id === bidderId);
  const maskedBidder = maskBidderName(bidder?.fullName ?? "Người dùng");

  // Sinh thông báo OUTBID cho người dẫn đầu cũ
  if (previousHighestId && previousHighestId !== bidderId) {
    db.notifications.push({
      id: db.nextIds.notification++,
      userId: previousHighestId,
      type: NotificationType.OUTBID,
      title: "Bạn vừa bị vượt giá",
      content: `Phiên ${product.title} vừa có mức giá mới ${amount.toLocaleString("vi-VN")} ₫.`,
      refType: "AUCTION",
      refId: auction.id,
      isRead: false,
      createdAt: nowIso,
    });
  }

  persistMockDb();

  // Phát sự kiện realtime trên mock bus
  publishAuctionEvent({
    type: "BID_PLACED",
    auctionId: auction.id,
    status: auction.status,
    currentPrice: auction.currentPrice,
    minNextBid: newMinNextBid,
    bidCount: auction.bidCount,
    highestBidderName: maskedBidder,
    reserveStatus: computeReserveStatus(
      auction.reservePrice,
      auction.currentPrice,
      auction.bidCount
    ),
    startTime: auction.startTime,
    endTime: auction.endTime,
    extensionCount: auction.extensionCount ?? 0,
    wasExtended,
    bid: {
      id: bidId,
      amount,
      bidderName: maskedBidder,
      createdAt: nowIso,
      isAuto,
    },
    createdAt: nowIso,
  });

  resolveCompetingMockAutoBids(auctionId, depth);

  const isNowLeading = auction.highestBidderId === bidderId;
  const wasAutoOutbid = !isNowLeading && auction.currentPrice > amount;

  return {
    bidId,
    auctionId: auction.id,
    amount,
    submittedAmount: amount,
    currentPrice: auction.currentPrice,
    bidCount: auction.bidCount,
    minNextBid: computeMinNextBid(auction),
    leading: isNowLeading,
    wasAutoOutbid,
    endTime: auction.endTime,
    extensionCount: auction.extensionCount ?? 0,
    wasExtended,
    isAuto,
  };
}

export function handleGetMyAutoBid(
  auctionId: number,
  authHeader?: string
): AutoBid | null {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const db = getMockDb();
  const auction = db.auctions.find((a) => a.id === auctionId);
  const found = (db.autoBids ?? []).find(
    (ab) => ab.auctionId === auctionId && ab.userId === user.id
  );
  return found ? toAutoBidDto(found, auction) : null;
}

export function handleUpsertAutoBid(
  auctionId: number,
  authHeader: string | undefined,
  body: Record<string, unknown>
): AutoBid {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const db = getMockDb();
  const auction = db.auctions.find((a) => a.id === auctionId);
  if (!auction) throw mockError("NOT_FOUND");

  const now = mockNowMs();
  if (
    auction.status !== AuctionStatus.ACTIVE ||
    Date.parse(auction.endTime) <= now
  ) {
    throw mockError("AUCTION_NOT_ACTIVE");
  }
  if (auction.sellerId === user.id) {
    throw mockError("SELF_BID_NOT_ALLOWED");
  }

  const maxAmount = Number(body.maxAmount);
  const minAllowed =
    auction.highestBidderId === user.id
      ? auction.currentPrice
      : computeMinNextBid(auction);

  if (!Number.isInteger(maxAmount) || maxAmount < minAllowed) {
    throw mockError(
      "BID_TOO_LOW",
      `Giá trần tự động tối thiểu là ${minAllowed.toLocaleString("vi-VN")} ₫`,
      { minNextBid: minAllowed }
    );
  }

  db.autoBids = db.autoBids ?? [];
  const nowIso = mockNowIso();
  let record = db.autoBids.find(
    (ab) => ab.auctionId === auctionId && ab.userId === user.id
  );

  if (record) {
    record.maxAmount = maxAmount;
    record.status = AutoBidStatus.ACTIVE;
    record.updatedAt = nowIso;
  } else {
    const nextId = db.nextIds.autoBid ?? db.autoBids.length + 1;
    db.nextIds.autoBid = nextId + 1;
    record = {
      id: nextId,
      auctionId,
      userId: user.id,
      maxAmount,
      status: AutoBidStatus.ACTIVE,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.autoBids.push(record);
  }
  persistMockDb();

  let wasExtended = false;
  if (auction.highestBidderId !== user.id) {
    const minNext = computeMinNextBid(auction);
    if (record.maxAmount >= minNext) {
      const placed = placeMockBidAsUser(auctionId, user.id, minNext, true, 0);
      wasExtended = Boolean(placed.wasExtended);
    }
  }

  return toAutoBidDto(record, auction, wasExtended);
}

export function handleCancelAutoBid(
  auctionId: number,
  authHeader?: string
): null {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const db = getMockDb();
  const record = (db.autoBids ?? []).find(
    (ab) =>
      ab.auctionId === auctionId &&
      ab.userId === user.id &&
      ab.status === AutoBidStatus.ACTIVE
  );
  if (!record) {
    throw mockError("NOT_FOUND", "Bạn chưa thiết lập đặt giá tự động cho phiên này.");
  }

  record.status = AutoBidStatus.CANCELLED;
  record.updatedAt = mockNowIso();
  persistMockDb();
  return null;
}

export function handlePlaceBid(
  auctionId: number,
  authHeader: string | undefined,
  body: Record<string, unknown>
): PlaceBidResponse {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const amount = Number(body.amount);
  return placeMockBidAsUser(auctionId, user.id, amount);
}

export function handleGetMyBids(
  authHeader: string | undefined,
  params: URLSearchParams
): Page<MyBidItem> {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const db = getMockDb();
  const auctionIdParam = params.get("auctionId");
  const page = Number(params.get("page") ?? "0");
  const size = Number(params.get("size") ?? "10");

  const myBids = db.bids
    .filter(
      (b) =>
        b.bidderId === user.id &&
        (!auctionIdParam || b.auctionId === Number(auctionIdParam))
    )
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map<MyBidItem>((b) => {
      const auction = db.auctions.find((a) => a.id === b.auctionId);
      const product = auction
        ? db.products.find((p) => p.id === auction.productId)
        : null;
      const primaryImage =
        product?.images.find((i) => i.isPrimary)?.imageUrl ??
        product?.images[0]?.imageUrl ??
        null;
      const order =
        auction?.status === AuctionStatus.ENDED && auction.winnerId === user.id
          ? db.orders.find((o) => o.auctionId === auction.id)
          : null;

      return {
        id: b.id,
        auctionId: b.auctionId,
        title: product?.title ?? `Phiên #${b.auctionId}`,
        primaryImageUrl: primaryImage,
        amount: b.amount,
        createdAt: b.createdAt,
        auctionStatus: auction?.status ?? AuctionStatus.ENDED,
        currentPrice: auction?.currentPrice ?? b.amount,
        endTime: auction?.endTime ?? b.createdAt,
        leading: auction?.highestBidderId === user.id,
        orderId: order?.id ?? null,
      };
    });

  return paginate(myBids, page, size);
}

const MIN_AUCTION_DURATION_MS = 60 * 60 * 1000;
const MAX_AUCTION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

function validateAuctionParams(body: Record<string, unknown>): {
  startPrice: number;
  bidIncrement: number;
  reservePrice: number | null;
  startTime: string;
  endTime: string;
} {
  const fields: Record<string, string> = {};
  const startPrice = Number(body.startPrice);
  const bidIncrement = Number(body.bidIncrement);
  const rawReserve = body.reservePrice;
  const reservePrice =
    rawReserve === undefined || rawReserve === null || rawReserve === ""
      ? null
      : Number(rawReserve);
  const startTime = typeof body.startTime === "string" ? body.startTime.trim() : "";
  const endTime = typeof body.endTime === "string" ? body.endTime.trim() : "";

  if (!Number.isInteger(startPrice) || startPrice <= 0) {
    fields.startPrice = "Giá khởi điểm phải là số nguyên lớn hơn 0";
  }
  if (!Number.isInteger(bidIncrement) || bidIncrement <= 0) {
    fields.bidIncrement = "Bước giá phải là số nguyên lớn hơn 0";
  }
  if (reservePrice !== null) {
    if (!Number.isInteger(reservePrice) || reservePrice <= 0) {
      fields.reservePrice = "Giá sàn phải là số nguyên dương";
    } else if (Number.isInteger(startPrice) && reservePrice < startPrice) {
      fields.reservePrice = "Giá sàn phải lớn hơn hoặc bằng giá khởi điểm";
    }
  }

  const now = mockNowMs();
  const startMs = Date.parse(startTime);
  const endMs = Date.parse(endTime);

  if (!startTime || Number.isNaN(startMs)) {
    fields.startTime = "Thời gian bắt đầu không hợp lệ";
  } else if (startMs <= now) {
    fields.startTime = "Thời gian bắt đầu phải ở tương lai";
  }

  if (!endTime || Number.isNaN(endMs)) {
    fields.endTime = "Thời gian kết thúc không hợp lệ";
  } else if (!Number.isNaN(startMs)) {
    if (endMs <= startMs) {
      fields.endTime = "Thời gian kết thúc phải sau thời gian bắt đầu";
    } else {
      const duration = endMs - startMs;
      if (duration < MIN_AUCTION_DURATION_MS) {
        fields.endTime = "Thời lượng phiên tối thiểu là 1 giờ";
      } else if (duration > MAX_AUCTION_DURATION_MS) {
        fields.endTime = "Thời lượng phiên tối đa là 30 ngày";
      }
    }
  }

  if (Object.keys(fields).length > 0) {
    throw mockError("VALIDATION_ERROR", "Dữ liệu đầu vào không hợp lệ", { fields });
  }

  return { startPrice, bidIncrement, reservePrice, startTime, endTime };
}

export function handleGetMyAuctions(
  authHeader: string | undefined,
  params: URLSearchParams
): Page<MyAuctionItem> {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const db = getMockDb();

  const statusParam = params.get("status");
  const keyword = (params.get("keyword") ?? "").trim().toLowerCase();
  const sort = params.get("sort") || "createdAt,desc";
  const page = Number(params.get("page") ?? "0");
  const size = Number(params.get("size") ?? "10");

  let list = db.auctions.filter((a) => {
    if (a.sellerId !== user.id) return false;
    if (statusParam && a.status !== statusParam) return false;
    if (keyword) {
      const product = db.products.find((p) => p.id === a.productId);
      if (!product || !product.title.toLowerCase().includes(keyword)) {
        return false;
      }
    }
    return true;
  });

  list = [...list].sort((a, b) => {
    switch (sort) {
      case "endTime,asc":
        return Date.parse(a.endTime) - Date.parse(b.endTime);
      case "currentPrice,desc":
        return b.currentPrice - a.currentPrice;
      case "currentPrice,asc":
        return a.currentPrice - b.currentPrice;
      case "createdAt,desc":
      default:
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    }
  });

  const mapped: MyAuctionItem[] = list.map((auction) => {
    const summary = toAuctionSummary(auction);
    const order =
      auction.status === AuctionStatus.ENDED
        ? db.orders.find((o) => o.auctionId === auction.id)
        : null;
    return {
      ...summary,
      reservePrice: auction.reservePrice,
      orderId: order?.id ?? null,
    };
  });

  return paginate(mapped, page, size);
}

export function handleCreateAuction(
  authHeader: string | undefined,
  body: Record<string, unknown>
): AuctionDetail {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const db = getMockDb();

  const productId = Number(body.productId);
  if (!Number.isInteger(productId) || productId <= 0) {
    throw mockError("VALIDATION_ERROR", "Dữ liệu đầu vào không hợp lệ", {
      fields: { productId: "Sản phẩm không hợp lệ" },
    });
  }

  const product = db.products.find((p) => p.id === productId);
  if (!product) throw mockError("NOT_FOUND");
  if (product.sellerId !== user.id) throw mockError("FORBIDDEN");

  const hasActiveAuction = db.auctions.some(
    (a) =>
      a.productId === productId &&
      (a.status === AuctionStatus.SCHEDULED || a.status === AuctionStatus.ACTIVE)
  );
  if (hasActiveAuction) {
    throw mockError("CONFLICT", "Sản phẩm đang có phiên đấu giá hoạt động");
  }
  if (product.status !== ProductStatus.AVAILABLE) {
    throw mockError("PRODUCT_NOT_AVAILABLE");
  }

  const validated = validateAuctionParams(body);
  const nowIso = mockNowIso();
  const auctionId = db.nextIds.auction++;

  const created: MockAuction = {
    id: auctionId,
    productId: product.id,
    sellerId: user.id,
    status: AuctionStatus.SCHEDULED,
    startPrice: validated.startPrice,
    bidIncrement: validated.bidIncrement,
    reservePrice: validated.reservePrice,
    currentPrice: validated.startPrice,
    bidCount: 0,
    highestBidderId: null,
    winnerId: null,
    finalPrice: null,
    startTime: validated.startTime,
    endTime: validated.endTime,
    closedAt: null,
    cancelReason: null,
    createdAt: nowIso,
  };

  db.auctions.unshift(created);
  product.status = ProductStatus.IN_AUCTION;
  product.everAuctioned = true;
  product.updatedAt = nowIso;

  persistMockDb();
  return handleGetAuctionDetail(auctionId, authHeader);
}

export function handleUpdateAuction(
  auctionId: number,
  authHeader: string | undefined,
  body: Record<string, unknown>
): AuctionDetail {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const db = getMockDb();

  const auction = db.auctions.find((a) => a.id === auctionId);
  if (!auction) throw mockError("NOT_FOUND");
  if (auction.sellerId !== user.id) throw mockError("FORBIDDEN");
  if (auction.status !== AuctionStatus.SCHEDULED) {
    throw mockError("AUCTION_NOT_EDITABLE");
  }

  const validated = validateAuctionParams(body);
  auction.startPrice = validated.startPrice;
  auction.currentPrice = validated.startPrice;
  auction.bidIncrement = validated.bidIncrement;
  auction.reservePrice = validated.reservePrice;
  auction.startTime = validated.startTime;
  auction.endTime = validated.endTime;

  persistMockDb();

  publishAuctionEvent({
    type: "AUCTION_UPDATED",
    auctionId: auction.id,
    status: auction.status,
    currentPrice: auction.currentPrice,
    minNextBid: computeMinNextBid(auction),
    bidCount: auction.bidCount,
    highestBidderName: null,
    reserveStatus: computeReserveStatus(
      auction.reservePrice,
      auction.currentPrice,
      auction.bidCount
    ),
    startTime: auction.startTime,
    endTime: auction.endTime,
    createdAt: mockNowIso(),
  });

  return handleGetAuctionDetail(auction.id, authHeader);
}

export function handleCancelAuction(
  auctionId: number,
  authHeader: string | undefined,
  body: Record<string, unknown>
): AuctionDetail {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const db = getMockDb();

  const auction = db.auctions.find((a) => a.id === auctionId);
  if (!auction) throw mockError("NOT_FOUND");
  if (auction.sellerId !== user.id) throw mockError("FORBIDDEN");

  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (reason.length < 3) {
    throw mockError("VALIDATION_ERROR", "Vui lòng nhập lý do hủy phiên", {
      fields: { reason: "Lý do hủy phiên tối thiểu 3 ký tự" },
    });
  }

  if (auction.status === AuctionStatus.ACTIVE && auction.bidCount > 0) {
    throw mockError("CANNOT_CANCEL");
  }

  if (
    auction.status !== AuctionStatus.SCHEDULED &&
    auction.status !== AuctionStatus.ACTIVE
  ) {
    throw mockError(
      "INVALID_STATUS_TRANSITION",
      "Chỉ có thể hủy phiên ở trạng thái Sắp diễn ra hoặc Đang diễn ra chưa có lượt đặt giá"
    );
  }

  const nowIso = mockNowIso();
  auction.status = AuctionStatus.CANCELLED;
  auction.cancelReason = reason;
  auction.closedAt = nowIso;

  const product = db.products.find((p) => p.id === auction.productId);
  if (product && product.status === ProductStatus.IN_AUCTION) {
    product.status = ProductStatus.AVAILABLE;
    product.updatedAt = nowIso;
  }

  // Thông báo AUCTION_CANCELLED cho người bán và người đang dẫn đầu (nếu có) — BR §7
  const productTitle = product?.title ?? `Phiên AUC-${auction.id}`;
  db.notifications.push({
    id: db.nextIds.notification++,
    userId: auction.sellerId,
    type: NotificationType.AUCTION_CANCELLED,
    title: `Phiên đấu giá AUC-${auction.id} đã bị hủy`,
    content: `Phiên "${productTitle}" đã bị hủy với lý do: ${reason}`,
    refType: "AUCTION",
    refId: auction.id,
    isRead: false,
    createdAt: nowIso,
  });
  if (
    auction.highestBidderId !== null &&
    auction.highestBidderId !== auction.sellerId
  ) {
    db.notifications.push({
      id: db.nextIds.notification++,
      userId: auction.highestBidderId,
      type: NotificationType.AUCTION_CANCELLED,
      title: `Phiên đấu giá AUC-${auction.id} đã bị hủy`,
      content: `Phiên "${productTitle}" bạn đang dẫn đầu đã bị hủy. Lý do: ${reason}`,
      refType: "AUCTION",
      refId: auction.id,
      isRead: false,
      createdAt: nowIso,
    });
  }

  persistMockDb();

  publishAuctionEvent({
    type: "AUCTION_CANCELLED",
    auctionId: auction.id,
    status: auction.status,
    currentPrice: auction.currentPrice,
    minNextBid: computeMinNextBid(auction),
    bidCount: auction.bidCount,
    highestBidderName: null,
    reserveStatus: computeReserveStatus(
      auction.reservePrice,
      auction.currentPrice,
      auction.bidCount
    ),
    startTime: auction.startTime,
    endTime: auction.endTime,
    createdAt: nowIso,
  });

  return handleGetAuctionDetail(auction.id, authHeader);
}
