import { mockError } from "./errors";
import {
  handleGetEmailPreferences,
  handleUpdateEmailPreferences,
} from "./handlers/email-preferences";
import {
  handleGetMyShop,
  handleUpdateMyShop,
  handleUploadMyShopBanner,
} from "./handlers/me-shop";
import { handleMarkAllNotificationsRead } from "./handlers/notifications";
import { handleGetAuctionPriceHistory } from "./handlers/price-history";
import { handleRelistAuction } from "./handlers/relist";
import {
  handleCreateOrderReview,
  handleGetOrderReviews,
  handleGetPublicUserReviews,
  handleUpdateReview,
} from "./handlers/reviews";
import {
  handleCreateSavedSearch,
  handleDeleteSavedSearch,
  handleGetMySavedSearches,
  handleUseSavedSearch,
} from "./handlers/saved-searches";
import {
  handleGetPublicShop,
  handleGetPublicShops,
  handleGetShopAuctions,
  handleGetShopReviews,
} from "./handlers/shops";
import {
  handleGetMyWatchlist,
  handleUnwatchAuction,
  handleWatchAuction,
} from "./handlers/watchlist";

function parseBody(data: unknown): Record<string, unknown> {
  if (!data) return {};
  if (typeof data === "string") {
    try {
      return JSON.parse(data) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof data === "object") return data as Record<string, unknown>;
  return {};
}

export async function routeMockRequest4a(
  method: string,
  path: string,
  params: URLSearchParams,
  authHeader: string | undefined,
  rawData?: unknown
): Promise<{ status: number; data: unknown } | null> {
  if (method === "POST" && path === "/notifications/read-all") {
    return { status: 200, data: handleMarkAllNotificationsRead(authHeader) };
  }

  // My Shop
  if (method === "GET" && path === "/me/shop") {
    return { status: 200, data: handleGetMyShop(authHeader) };
  }
  if (method === "PUT" && path === "/me/shop") {
    return { status: 200, data: handleUpdateMyShop(authHeader, parseBody(rawData)) };
  }
  if (method === "POST" && path === "/me/shop/banner") {
    if (!(rawData instanceof FormData)) {
      throw mockError("INVALID_IMAGE", "Yêu cầu tải ảnh bìa phải là multipart/form-data");
    }
    return { status: 200, data: await handleUploadMyShopBanner(authHeader, rawData) };
  }

  // Public Shops
  if (method === "GET" && path === "/shops") {
    return { status: 200, data: handleGetPublicShops(params) };
  }
  const shopAuctionsMatch = path.match(/^\/shops\/([^/]+)\/auctions$/);
  if (method === "GET" && shopAuctionsMatch) {
    return {
      status: 200,
      data: handleGetShopAuctions(
        decodeURIComponent(shopAuctionsMatch[1]),
        params,
        authHeader
      ),
    };
  }
  const shopReviewsMatch = path.match(/^\/shops\/([^/]+)\/reviews$/);
  if (method === "GET" && shopReviewsMatch) {
    return {
      status: 200,
      data: handleGetShopReviews(decodeURIComponent(shopReviewsMatch[1]), params),
    };
  }
  const shopDetailMatch = path.match(/^\/shops\/([^/]+)$/);
  if (method === "GET" && shopDetailMatch) {
    return {
      status: 200,
      data: handleGetPublicShop(decodeURIComponent(shopDetailMatch[1])),
    };
  }

  // Watchlist
  const auctionWatchMatch = path.match(/^\/auctions\/(\d+)\/watch$/);
  if (auctionWatchMatch) {
    const auctionId = Number(auctionWatchMatch[1]);
    if (method === "PUT") {
      return { status: 200, data: handleWatchAuction(auctionId, authHeader) };
    }
    if (method === "DELETE") {
      return { status: 200, data: handleUnwatchAuction(auctionId, authHeader) };
    }
  }
  if (method === "GET" && path === "/me/watchlist") {
    return { status: 200, data: handleGetMyWatchlist(authHeader, params) };
  }

  // Price history & Relist
  const priceHistoryMatch = path.match(/^\/auctions\/(\d+)\/price-history$/);
  if (method === "GET" && priceHistoryMatch) {
    return {
      status: 200,
      data: handleGetAuctionPriceHistory(Number(priceHistoryMatch[1]), authHeader),
    };
  }
  const relistMatch = path.match(/^\/auctions\/(\d+)\/relist$/);
  if (method === "POST" && relistMatch) {
    return {
      status: 201,
      data: handleRelistAuction(
        Number(relistMatch[1]),
        authHeader,
        parseBody(rawData)
      ),
    };
  }

  // Two-way Reviews
  const orderReviewsMatch = path.match(/^\/orders\/(\d+)\/reviews$/);
  if (orderReviewsMatch) {
    const orderId = Number(orderReviewsMatch[1]);
    if (method === "GET") {
      return { status: 200, data: handleGetOrderReviews(orderId, authHeader) };
    }
    if (method === "POST") {
      return {
        status: 201,
        data: handleCreateOrderReview(orderId, authHeader, parseBody(rawData)),
      };
    }
  }
  const reviewUpdateMatch = path.match(/^\/reviews\/(\d+)$/);
  if (method === "PUT" && reviewUpdateMatch) {
    return {
      status: 200,
      data: handleUpdateReview(
        Number(reviewUpdateMatch[1]),
        authHeader,
        parseBody(rawData)
      ),
    };
  }
  const userReviewsMatch = path.match(/^\/users\/(\d+)\/reviews$/);
  if (method === "GET" && userReviewsMatch) {
    return {
      status: 200,
      data: handleGetPublicUserReviews(Number(userReviewsMatch[1]), params),
    };
  }

  // Saved Searches
  if (method === "GET" && path === "/me/saved-searches") {
    return { status: 200, data: handleGetMySavedSearches(authHeader) };
  }
  if (method === "POST" && path === "/me/saved-searches") {
    return {
      status: 201,
      data: handleCreateSavedSearch(authHeader, parseBody(rawData)),
    };
  }
  const savedSearchUseMatch = path.match(/^\/me\/saved-searches\/(\d+)\/use$/);
  if (method === "POST" && savedSearchUseMatch) {
    return {
      status: 200,
      data: handleUseSavedSearch(Number(savedSearchUseMatch[1]), authHeader),
    };
  }
  const savedSearchDeleteMatch = path.match(/^\/me\/saved-searches\/(\d+)$/);
  if (method === "DELETE" && savedSearchDeleteMatch) {
    return {
      status: 204,
      data: handleDeleteSavedSearch(Number(savedSearchDeleteMatch[1]), authHeader),
    };
  }

  // Email Preferences
  if (method === "GET" && path === "/me/email-preferences") {
    return { status: 200, data: handleGetEmailPreferences(authHeader) };
  }
  if (method === "PUT" && path === "/me/email-preferences") {
    return {
      status: 200,
      data: handleUpdateEmailPreferences(authHeader, parseBody(rawData)),
    };
  }

  return null;
}
