import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import type { AdminDashboardResponse } from "@/lib/api/contract";
import {
  AuctionStatus,
  OrderStatus,
  ReportStatus,
  SellerTier,
  UserRole,
} from "@/types/enums";
import { requireMockAuth } from "../auth";
import { getMockDb, mockNowMs } from "../db";
import { mockError } from "../errors";

dayjs.extend(utc);
dayjs.extend(timezone);

const TZ = "Asia/Ho_Chi_Minh";

export function handleAdminGetDashboard(
  authHeader: string | undefined,
  params: URLSearchParams
): AdminDashboardResponse {
  requireMockAuth(authHeader, [UserRole.ADMIN]);
  const db = getMockDb();

  const today = dayjs(mockNowMs()).tz(TZ);
  const toStr = params.get("to") || today.format("YYYY-MM-DD");
  const fromStr =
    params.get("from") || today.subtract(29, "day").format("YYYY-MM-DD");

  const fromDate = dayjs.utc(fromStr, "YYYY-MM-DD", true);
  const toDate = dayjs.utc(toStr, "YYYY-MM-DD", true);
  if (!fromDate.isValid() || !toDate.isValid() || fromDate.isAfter(toDate)) {
    throw mockError("VALIDATION_ERROR", "Khoảng ngày không hợp lệ.");
  }
  const span = toDate.diff(fromDate, "day") + 1;
  if (span > 180) {
    throw mockError("VALIDATION_ERROR", "Khoảng thời gian tối đa 180 ngày.");
  }

  const dailySeries = Array.from({ length: span }).map((_, idx) => {
    const d = fromDate.add(idx, "day");
    const wave = (idx * 7 + 3) % 11;
    const completed = wave >= 6 ? Math.floor(wave / 3) : 0;
    return {
      date: d.format("YYYY-MM-DD"),
      newUsers: wave % 3 === 0 ? 2 : 1,
      auctionsCreated: wave % 2 === 0 ? 2 : 1,
      bidsPlaced: 4 + wave * 2,
      ordersCompleted: completed,
      gmv: completed * 4_500_000 + (wave % 4) * 850_000,
    };
  });

  const completedGmv = dailySeries.reduce((s, p) => s + p.gmv, 0);
  const ordersCompleted = dailySeries.reduce((s, p) => s + p.ordersCompleted, 0);
  const ordersCreated = Math.max(ordersCompleted + 3, db.orders.length);

  const activeAuctionsNow = db.auctions.filter(
    (a) => a.status === AuctionStatus.ACTIVE
  ).length;
  const pendingReportsNow = db.reports.filter(
    (r) => r.status === ReportStatus.PENDING
  ).length;
  const ordersExpired = db.orders.filter(
    (o) => o.status === OrderStatus.EXPIRED
  ).length;
  const ordersCancelled = db.orders.filter(
    (o) => o.status === OrderStatus.CANCELLED
  ).length;

  return {
    from: fromStr,
    to: toStr,
    timezone: TZ,
    summary: {
      newUsers: dailySeries.reduce((s, p) => s + p.newUsers, 0),
      activeAuctionsNow,
      auctionsCreated: dailySeries.reduce((s, p) => s + p.auctionsCreated, 0),
      auctionsEnded: Math.max(4, ordersCompleted),
      auctionsUnsold: 2,
      ordersCreated,
      ordersCompleted,
      ordersExpired,
      ordersCancelled,
      completedGmv,
      avgOrderValue:
        ordersCompleted > 0 ? Math.round(completedGmv / ordersCompleted) : 0,
      paymentSuccessRate:
        ordersCreated > 0
          ? Number(((ordersCompleted / ordersCreated) * 100).toFixed(1)) / 100
          : 0,
      unsoldRate: 0.18,
      pendingReportsNow,
      deactivatedShopsNow: 0,
      hiddenReviewsNow: 1,
      newReviews: 6,
    },
    dailySeries,
    topCategories: db.categories.slice(0, 5).map((cat, idx) => ({
      categoryId: cat.id,
      categoryName: cat.name,
      auctionCount: Math.max(1, 12 - idx * 2),
      completedOrderCount: Math.max(1, 7 - idx),
      gmv: (6 - idx) * 12_500_000,
    })),
    topShops: [
      {
        shopId: 2,
        shopName: "Minh Quân Collectors",
        slug: "minh-quan-collectors",
        sellerTier: SellerTier.TOP_RATED,
        ratingAvg: 4.9,
        ratingCount: 18,
        weightedScore: 4.78,
        completedOrdersCount: 24,
      },
      {
        shopId: 3,
        shopName: "Lan Anh Boutique",
        slug: "lan-anh-boutique",
        sellerTier: SellerTier.TRUSTED,
        ratingAvg: 4.6,
        ratingCount: 7,
        weightedScore: 4.35,
        completedOrdersCount: 8,
      },
      {
        shopId: 4,
        shopName: "Hoàng Nam Tech",
        slug: "hoang-nam-tech",
        sellerTier: SellerTier.NEW,
        ratingAvg: 0,
        ratingCount: 0,
        weightedScore: 0,
        completedOrdersCount: 1,
      },
    ],
  };
}
