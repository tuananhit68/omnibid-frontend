import type {
  AuctionSummary,
  Page,
  ReviewItem,
  ShopDetail,
  ShopSummary,
  UserReviewsResponse,
} from "@/lib/api/contract";
import {
  AuctionStatus,
  ProductStatus,
  ReviewRole,
  SellerTier,
  UserRole,
  UserStatus,
} from "@/types/enums";
import { resolveOptionalUser } from "../auth";
import { getMockDb, maskBidderName } from "../db";
import { mockError } from "../errors";
import { makeNeutralSvgDataUrl } from "../seed";
import { paginate } from "./categories";
import { toAuctionSummary } from "./auctions";

interface MockShopPreset {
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

const SHOP_PRESETS_BY_USER_ID: Record<number, MockShopPreset> = {
  2: {
    shopName: "Minh Quân Collectors",
    slug: "minh-quan-collectors",
    description:
      "Chuyên đồng hồ cơ, máy ảnh film và đồ sưu tầm tuyển chọn, bảo hành minh bạch và giao hàng toàn quốc.",
    bannerUrl: makeNeutralSvgDataUrl(
      "Minh Quân Collectors",
      "Đồng hồ cơ · Máy ảnh · Đồ sưu tầm",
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
    description:
      "Thời trang thiết kế, phụ kiện thủ công và sách phiên bản giới hạn.",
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

const ALLOWED_SHOP_SORTS = new Set([
  "weightedScore,desc",
  "completedOrdersCount,desc",
  "createdAt,desc",
]);

function buildMockShopForUser(userId: number): ShopDetail | null {
  const db = getMockDb();
  const user = db.users.find(
    (u) => u.id === userId && u.role === UserRole.USER && u.status === UserStatus.ACTIVE
  );
  if (!user) return null;

  const preset = SHOP_PRESETS_BY_USER_ID[user.id];
  const activeAuctionCount = db.auctions.filter((a) => {
    if (a.sellerId !== user.id || a.status !== AuctionStatus.ACTIVE) return false;
    const prod = db.products.find((p) => p.id === a.productId);
    return Boolean(prod && prod.status !== ProductStatus.HIDDEN);
  }).length;

  return {
    id: user.id * 10,
    ownerId: user.id,
    ownerName: user.fullName,
    ownerAvatarUrl: user.avatarUrl,
    shopName: preset?.shopName ?? `Gian hàng ${user.fullName}`,
    slug: preset?.slug ?? `shop-${user.id}`,
    description: preset?.description ?? null,
    bannerUrl: preset?.bannerUrl ?? null,
    ratingAvg: preset?.ratingAvg ?? 0,
    ratingCount: preset?.ratingCount ?? 0,
    weightedScore: preset?.weightedScore ?? 0,
    completedOrdersCount: preset?.completedOrdersCount ?? 0,
    sellerTier: preset?.sellerTier ?? SellerTier.NEW,
    activeAuctionCount,
    isActive: true,
    createdAt: user.createdAt,
  };
}

export function getMockShopMetadataForSeller(sellerId: number) {
  const shop = buildMockShopForUser(sellerId);
  if (!shop) {
    return {
      shopSlug: null,
      shopName: null,
      sellerRatingAvg: 0,
      sellerRatingCount: 0,
      sellerWeightedScore: 0,
      sellerTier: SellerTier.NEW,
    };
  }
  return {
    shopSlug: shop.slug,
    shopName: shop.shopName,
    sellerRatingAvg: shop.ratingAvg,
    sellerRatingCount: shop.ratingCount,
    sellerWeightedScore: shop.weightedScore,
    sellerTier: shop.sellerTier,
  };
}

function getAllActiveShops(): ShopDetail[] {
  const db = getMockDb();
  const shops: ShopDetail[] = [];
  for (const user of db.users) {
    const shop = buildMockShopForUser(user.id);
    if (shop) shops.push(shop);
  }
  return shops;
}

function resolveShopBySlugOrId(slugOrId: string): ShopDetail {
  const normalized = slugOrId.trim().toLowerCase();
  const shops = getAllActiveShops();
  const found = shops.find(
    (s) =>
      s.slug.toLowerCase() === normalized ||
      String(s.id) === normalized ||
      String(s.ownerId) === normalized
  );
  if (!found) {
    throw mockError("NOT_FOUND", "Không tìm thấy cửa hàng");
  }
  return found;
}

export function handleGetPublicShops(
  params: URLSearchParams
): Page<ShopSummary> {
  const keyword = (params.get("keyword") ?? "").trim().toLowerCase();
  const sort = params.get("sort") || "weightedScore,desc";
  const page = Number(params.get("page") ?? "0");
  const size = Number(params.get("size") ?? "12");

  if (!ALLOWED_SHOP_SORTS.has(sort)) {
    throw mockError("VALIDATION_ERROR", "Tham số sắp xếp không hợp lệ");
  }

  let list = getAllActiveShops();
  if (keyword) {
    list = list.filter(
      (s) =>
        s.shopName.toLowerCase().includes(keyword) ||
        s.ownerName.toLowerCase().includes(keyword)
    );
  }

  list = [...list].sort((a, b) => {
    switch (sort) {
      case "completedOrdersCount,desc":
        return b.completedOrdersCount - a.completedOrdersCount;
      case "createdAt,desc":
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      case "weightedScore,desc":
      default:
        return b.weightedScore - a.weightedScore;
    }
  });

  return paginate(list, page, size);
}

export function handleGetPublicShop(slugOrId: string): ShopDetail {
  return resolveShopBySlugOrId(slugOrId);
}

export function handleGetShopAuctions(
  slugOrId: string,
  params: URLSearchParams,
  authHeader?: string
): Page<AuctionSummary> {
  const shop = resolveShopBySlugOrId(slugOrId);
  const viewer = resolveOptionalUser(authHeader);
  const db = getMockDb();
  const statusParam = params.get("status");
  const page = Number(params.get("page") ?? "0");
  const size = Number(params.get("size") ?? "12");

  const list = db.auctions
    .filter((a) => {
      if (a.sellerId !== shop.ownerId) return false;
      const product = db.products.find((p) => p.id === a.productId);
      if (!product || product.status === ProductStatus.HIDDEN) return false;
      if (statusParam && a.status !== statusParam) return false;
      return true;
    })
    .sort((a, b) => Date.parse(a.endTime) - Date.parse(b.endTime))
    .map((a) => toAuctionSummary(a, viewer?.id));

  return paginate(list, page, size);
}

export function handleGetShopReviews(
  slugOrId: string,
  params: URLSearchParams
): UserReviewsResponse {
  const shop = resolveShopBySlugOrId(slugOrId);
  const page = Number(params.get("page") ?? "0");
  const size = Number(params.get("size") ?? "10");

  const sampleReviews: ReviewItem[] =
    shop.ownerId === 2
      ? [
          {
            id: 101,
            orderId: 4,
            reviewerId: 3,
            reviewerName: maskBidderName("Nguyễn Thị Lan Anh"),
            revieweeId: 2,
            reviewRole: ReviewRole.BUYER_TO_SELLER,
            rating: 5,
            comment:
              "Sản phẩm đúng mô tả, đóng gói rất cẩn thận và giao hàng nhanh hơn dự kiến.",
            editedAt: null,
            isHidden: false,
            createdAt: shop.createdAt,
            updatedAt: shop.createdAt,
          },
          {
            id: 102,
            orderId: 5,
            reviewerId: 4,
            reviewerName: maskBidderName("Lê Hoàng Nam"),
            revieweeId: 2,
            reviewRole: ReviewRole.BUYER_TO_SELLER,
            rating: 5,
            comment: "Chủ shop phản hồi rõ ràng, đồng hồ chạy chuẩn xác.",
            editedAt: null,
            isHidden: false,
            createdAt: shop.createdAt,
            updatedAt: shop.createdAt,
          },
        ]
      : [];

  const breakdown: Record<string, number> = {
    "5": shop.ownerId === 2 ? 16 : shop.ratingCount,
    "4": shop.ownerId === 2 ? 2 : 0,
    "3": 0,
    "2": 0,
    "1": 0,
  };

  return {
    ratingAvg: shop.ratingAvg,
    ratingCount: shop.ratingCount,
    weightedScore: shop.weightedScore,
    ratingBreakdown: breakdown,
    reviews: paginate(sampleReviews, page, size),
  };
}
