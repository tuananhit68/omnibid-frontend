import type {
  AdminShopDetail,
  AdminShopItem,
  Page,
  ReportShopTarget,
} from "@/lib/api/contract";
import { AuctionStatus, SellerTier, UserRole } from "@/types/enums";
import { requireMockAuth } from "../auth";
import { getMockDb, mockNowIso } from "../db";
import { mockError } from "../errors";
import { makeNeutralSvgDataUrl } from "../seed";
import { paginate } from "./categories";

interface MockAdminShopState {
  isActive: boolean;
  deactivatedReason: string | null;
  deactivatedAt: string | null;
}

const SHOP_STATE_BY_ID = new Map<number, MockAdminShopState>();

const PRESETS: Record<
  number,
  {
    shopName: string;
    slug: string;
    description: string;
    bannerUrl: string | null;
    ratingAvg: number;
    ratingCount: number;
    weightedScore: number;
    completedOrdersCount: number;
    sellerTier: SellerTier;
  }
> = {
  2: {
    shopName: "Minh Quân Collectors",
    slug: "minh-quan-collectors",
    description:
      "Chuyên đồng hồ cơ, máy ảnh film và đồ sưu tầm tuyển chọn, bảo hành minh bạch.",
    bannerUrl: makeNeutralSvgDataUrl(
      "Minh Quân Collectors",
      "Đồng hồ cơ · Máy ảnh",
      "#0037b0",
      "#e9edff"
    ),
    ratingAvg: 4.9,
    ratingCount: 18,
    weightedScore: 4.78,
    completedOrdersCount: 24,
    sellerTier: SellerTier.TOP_RATED,
  },
  3: {
    shopName: "Lan Anh Boutique",
    slug: "lan-anh-boutique",
    description: "Thời trang thiết kế, phụ kiện thủ công và sách phiên bản giới hạn.",
    bannerUrl: makeNeutralSvgDataUrl(
      "Lan Anh Boutique",
      "Thời trang & Sách giới hạn",
      "#1d4ed8",
      "#eff6ff"
    ),
    ratingAvg: 4.6,
    ratingCount: 7,
    weightedScore: 4.35,
    completedOrdersCount: 8,
    sellerTier: SellerTier.TRUSTED,
  },
  4: {
    shopName: "Hoàng Nam Tech",
    slug: "hoang-nam-tech",
    description: "Thiết bị công nghệ và âm thanh cá nhân đã kiểm định kỹ.",
    bannerUrl: null,
    ratingAvg: 0,
    ratingCount: 0,
    weightedScore: 0,
    completedOrdersCount: 1,
    sellerTier: SellerTier.NEW,
  },
};

function buildAllAdminShops(): AdminShopDetail[] {
  const db = getMockDb();
  return db.users
    .filter((u) => u.role === UserRole.USER)
    .map((u) => {
      const preset = PRESETS[u.id];
      const state = SHOP_STATE_BY_ID.get(u.id) ?? {
        isActive: true,
        deactivatedReason: null,
        deactivatedAt: null,
      };
      const openAuctionCount = db.auctions.filter(
        (a) =>
          a.sellerId === u.id &&
          (a.status === AuctionStatus.ACTIVE ||
            a.status === AuctionStatus.SCHEDULED)
      ).length;

      return {
        id: u.id,
        ownerId: u.id,
        ownerName: u.fullName,
        ownerEmail: u.email,
        ownerStatus: u.status,
        ownerWarningCount: u.warningCount ?? 0,
        shopName: preset?.shopName ?? `Cửa hàng ${u.fullName}`,
        slug: preset?.slug ?? `shop-${u.id}`,
        description: preset?.description ?? null,
        bannerUrl: preset?.bannerUrl ?? null,
        ratingAvg: preset?.ratingAvg ?? 0,
        ratingCount: preset?.ratingCount ?? 0,
        weightedScore: preset?.weightedScore ?? 0,
        completedOrdersCount: preset?.completedOrdersCount ?? 0,
        openAuctionCount,
        sellerTier: preset?.sellerTier ?? SellerTier.NEW,
        isActive: state.isActive,
        deactivatedReason: state.deactivatedReason,
        deactivatedAt: state.deactivatedAt,
        createdAt: u.createdAt,
      };
    });
}

export function getMockShopSummaryForReport(
  shopId: number
): ReportShopTarget | null {
  const shop = buildAllAdminShops().find((s) => s.id === shopId);
  if (!shop) return null;
  return {
    id: shop.id,
    shopName: shop.shopName,
    slug: shop.slug,
    ownerId: shop.ownerId,
    isActive: shop.isActive,
  };
}

export function handleAdminGetShops(
  authHeader: string | undefined,
  params: URLSearchParams
): Page<AdminShopItem> {
  requireMockAuth(authHeader, [UserRole.ADMIN]);

  const keyword = (params.get("keyword") ?? "").trim().toLowerCase();
  const isActiveStr = params.get("isActive");
  const tier = params.get("tier") as SellerTier | null;
  const sort = params.get("sort") || "createdAt,desc";
  const page = Math.max(0, Number(params.get("page") ?? "0") || 0);
  const size = Math.min(100, Math.max(1, Number(params.get("size") ?? "20") || 20));

  let list = buildAllAdminShops().filter((s) => {
    if (keyword) {
      const hay = `${s.shopName} ${s.slug} ${s.ownerName ?? ""} ${s.ownerEmail ?? ""}`.toLowerCase();
      if (!hay.includes(keyword)) return false;
    }
    if (isActiveStr === "true" && !s.isActive) return false;
    if (isActiveStr === "false" && s.isActive) return false;
    if (tier && s.sellerTier !== tier) return false;
    return true;
  });

  list = [...list].sort((a, b) => {
    if (sort === "weightedScore,desc") return b.weightedScore - a.weightedScore;
    if (sort === "ratingCount,desc") return b.ratingCount - a.ratingCount;
    if (sort === "completedOrdersCount,desc") {
      return b.completedOrdersCount - a.completedOrdersCount;
    }
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });

  return paginate(list, page, size);
}

export function handleAdminGetShopDetail(
  shopId: number,
  authHeader: string | undefined
): AdminShopDetail {
  requireMockAuth(authHeader, [UserRole.ADMIN]);
  const shop = buildAllAdminShops().find((s) => s.id === shopId);
  if (!shop) throw mockError("NOT_FOUND", "Không tìm thấy cửa hàng.");
  return shop;
}

export function handleAdminDeactivateShop(
  shopId: number,
  authHeader: string | undefined,
  body: Record<string, unknown>
): AdminShopDetail {
  requireMockAuth(authHeader, [UserRole.ADMIN]);
  const shop = buildAllAdminShops().find((s) => s.id === shopId);
  if (!shop) throw mockError("NOT_FOUND", "Không tìm thấy cửa hàng.");
  if (!shop.isActive) throw mockError("SHOP_ALREADY_INACTIVE");

  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (reason.length < 5 || reason.length > 500) {
    throw mockError("VALIDATION_ERROR", "Lý do tạm khóa phải từ 5 đến 500 ký tự.", {
      fields: { reason: "Lý do tạm khóa phải từ 5 đến 500 ký tự." },
    });
  }

  SHOP_STATE_BY_ID.set(shopId, {
    isActive: false,
    deactivatedReason: reason,
    deactivatedAt: mockNowIso(),
  });

  return buildAllAdminShops().find((s) => s.id === shopId)!;
}

export function handleAdminReactivateShop(
  shopId: number,
  authHeader: string | undefined
): AdminShopDetail {
  requireMockAuth(authHeader, [UserRole.ADMIN]);
  const shop = buildAllAdminShops().find((s) => s.id === shopId);
  if (!shop) throw mockError("NOT_FOUND", "Không tìm thấy cửa hàng.");
  if (shop.isActive) throw mockError("SHOP_ALREADY_ACTIVE");

  SHOP_STATE_BY_ID.set(shopId, {
    isActive: true,
    deactivatedReason: null,
    deactivatedAt: null,
  });

  return buildAllAdminShops().find((s) => s.id === shopId)!;
}
