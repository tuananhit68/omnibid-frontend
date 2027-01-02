import type {
  AdminAnomaliesResponse,
  AdminAnomalyItem,
} from "@/lib/api/contract";
import {
  AnomalySeverity,
  AnomalyType,
  AuctionStatus,
  UserRole,
} from "@/types/enums";
import { requireMockAuth } from "../auth";
import { getMockDb, mockNowIso } from "../db";

const SEVERITY_RANK: Record<AnomalySeverity, number> = {
  [AnomalySeverity.LOW]: 1,
  [AnomalySeverity.MEDIUM]: 2,
  [AnomalySeverity.HIGH]: 3,
};

export function handleAdminGetAnomalies(
  authHeader: string | undefined,
  params: URLSearchParams
): AdminAnomaliesResponse {
  requireMockAuth(authHeader, [UserRole.ADMIN]);
  const db = getMockDb();

  const filterType = params.get("type") as AnomalyType | null;
  const minSeverity = params.get("minSeverity") as AnomalySeverity | null;
  const limit = Math.min(100, Math.max(1, Number(params.get("limit") ?? "50") || 50));

  const firstAuction = db.auctions[0];
  const secondAuction = db.auctions[1] ?? firstAuction;

  const seeded: AdminAnomalyItem[] = [
    {
      auctionId: firstAuction?.id ?? 1,
      productId: firstAuction?.productId ?? 1,
      productTitle:
        db.products.find((p) => p.id === firstAuction?.productId)?.title ??
        "Đồng hồ cơ Omega Seamaster 1972",
      sellerId: firstAuction?.sellerId ?? 2,
      sellerName:
        db.users.find((u) => u.id === (firstAuction?.sellerId ?? 2))?.fullName ??
        "Trần Minh Quân",
      status: firstAuction?.status ?? AuctionStatus.ACTIVE,
      startPrice: firstAuction?.startPrice ?? 5_000_000,
      currentPrice: (firstAuction?.startPrice ?? 5_000_000) * 4,
      bidCount: 28,
      extensionCount: 6,
      endTime: firstAuction?.endTime ?? mockNowIso(),
      severity: AnomalySeverity.HIGH,
      score: 82,
      signals: [
        {
          type: AnomalyType.RAPID_PRICE_SPIKE,
          severity: AnomalySeverity.HIGH,
          label: "Tăng giá đột biến",
          detail: "Giá hiện tại gấp 4,0 lần giá khởi điểm chỉ trong 18 phút.",
        },
        {
          type: AnomalyType.HEAVY_EXTENSION,
          severity: AnomalySeverity.MEDIUM,
          label: "Gia hạn nhiều lần",
          detail: "Phiên đã kích hoạt gia hạn anti-sniping 6 lần liên tiếp.",
        },
      ],
    },
    {
      auctionId: secondAuction?.id ?? 2,
      productId: secondAuction?.productId ?? 2,
      productTitle:
        db.products.find((p) => p.id === secondAuction?.productId)?.title ??
        "Máy ảnh film Leica M3",
      sellerId: secondAuction?.sellerId ?? 2,
      sellerName:
        db.users.find((u) => u.id === (secondAuction?.sellerId ?? 2))?.fullName ??
        "Trần Minh Quân",
      status: secondAuction?.status ?? AuctionStatus.ACTIVE,
      startPrice: secondAuction?.startPrice ?? 12_000_000,
      currentPrice: (secondAuction?.startPrice ?? 12_000_000) + 3_500_000,
      bidCount: 15,
      extensionCount: 2,
      endTime: secondAuction?.endTime ?? mockNowIso(),
      severity: AnomalySeverity.MEDIUM,
      score: 54,
      signals: [
        {
          type: AnomalyType.BIDDER_CONCENTRATION,
          severity: AnomalySeverity.MEDIUM,
          label: "Tập trung đặt giá bất thường",
          detail: "2 tài khoản chiếm 86% tổng số lượt đặt giá (cần kiểm tra auto-bid).",
        },
      ],
    },
  ];

  const filtered = seeded
    .filter((item) => {
      if (filterType && !item.signals.some((s) => s.type === filterType)) {
        return false;
      }
      if (
        minSeverity &&
        SEVERITY_RANK[item.severity] < SEVERITY_RANK[minSeverity]
      ) {
        return false;
      }
      return true;
    })
    .slice(0, limit);

  return {
    generatedAt: mockNowIso(),
    totalFlagged: filtered.length,
    highCount: filtered.filter((i) => i.severity === AnomalySeverity.HIGH).length,
    mediumCount: filtered.filter((i) => i.severity === AnomalySeverity.MEDIUM)
      .length,
    lowCount: filtered.filter((i) => i.severity === AnomalySeverity.LOW).length,
    items: filtered,
  };
}
