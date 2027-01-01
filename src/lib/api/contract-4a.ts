/**
 * OmniBid v4 — Hợp đồng DTO bổ sung cho Đợt 4a (Shop, Review, Watchlist,
 * Saved Search, Email Preferences, Read-All Notifications, Price History, Relist).
 */
import { z } from "zod";
import { ReviewRole, SellerTier } from "@/types/enums";

function createPagedSchema<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.object({
    content: z.array(itemSchema),
    page: z.number(),
    size: z.number(),
    totalElements: z.number(),
    totalPages: z.number(),
  });
}

// --------------------------------------------------
// 1. Shop & Seller Tier
// --------------------------------------------------
export const SellerTierSchema = z.enum([
  SellerTier.NEW,
  SellerTier.TRUSTED,
  SellerTier.TOP_RATED,
]);

export const ShopSummarySchema = z.object({
  id: z.number(),
  ownerId: z.number(),
  ownerName: z.string(),
  ownerAvatarUrl: z.string().nullable(),
  shopName: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  bannerUrl: z.string().nullable(),
  ratingAvg: z.number(),
  ratingCount: z.number(),
  weightedScore: z.number(),
  completedOrdersCount: z.number(),
  sellerTier: SellerTierSchema,
  activeAuctionCount: z.number(),
  isActive: z.boolean(),
  createdAt: z.string(),
});
export type ShopSummary = z.infer<typeof ShopSummarySchema>;

export const ShopDetailSchema = ShopSummarySchema;
export type ShopDetail = z.infer<typeof ShopDetailSchema>;

export const ShopBannerResponseSchema = z.object({
  bannerUrl: z.string(),
});
export type ShopBannerResponse = z.infer<typeof ShopBannerResponseSchema>;

export const ShopRatingBreakdownSchema = z.record(z.string(), z.number());
export type ShopRatingBreakdown = z.infer<typeof ShopRatingBreakdownSchema>;

// --------------------------------------------------
// 2. Two-way Reviews
// --------------------------------------------------
export const ReviewRoleSchema = z.enum([
  ReviewRole.BUYER_TO_SELLER,
  ReviewRole.SELLER_TO_BUYER,
]);

export const ReviewItemSchema = z.object({
  id: z.number(),
  orderId: z.number(),
  reviewerId: z.number(),
  reviewerName: z.string(),
  revieweeId: z.number(),
  reviewRole: ReviewRoleSchema,
  rating: z.number(),
  comment: z.string().nullable(),
  editedAt: z.string().nullable(),
  isHidden: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string().nullable().optional(),
});
export type ReviewItem = z.infer<typeof ReviewItemSchema>;

export const OrderReviewsResponseSchema = z.object({
  orderId: z.number(),
  canReview: z.boolean(),
  myReview: ReviewItemSchema.nullable(),
  counterpartyReview: ReviewItemSchema.nullable(),
  reviews: z.array(ReviewItemSchema),
});
export type OrderReviewsResponse = z.infer<typeof OrderReviewsResponseSchema>;

export const UserReviewsResponseSchema = z.object({
  ratingAvg: z.number(),
  ratingCount: z.number(),
  weightedScore: z.number(),
  ratingBreakdown: ShopRatingBreakdownSchema,
  reviews: createPagedSchema(ReviewItemSchema),
});
export type UserReviewsResponse = z.infer<typeof UserReviewsResponseSchema>;

// --------------------------------------------------
// 3. Watchlist & Read-All Notifications
// --------------------------------------------------
export const WatchlistToggleResponseSchema = z.object({
  auctionId: z.number(),
  isWatching: z.boolean(),
  watchCount: z.number(),
});
export type WatchlistToggleResponse = z.infer<
  typeof WatchlistToggleResponseSchema
>;

export const ReadAllNotificationsResponseSchema = z.object({
  updatedCount: z.number(),
});
export type ReadAllNotificationsResponse = z.infer<
  typeof ReadAllNotificationsResponseSchema
>;

// --------------------------------------------------
// 4. Price History
// --------------------------------------------------
export const PriceHistoryPointSchema = z.object({
  seq: z.number(),
  amount: z.number(),
  delta: z.number(),
  createdAt: z.string(),
  isAuto: z.boolean(),
  maskedBidder: z.string().nullable(),
});
export type PriceHistoryPoint = z.infer<typeof PriceHistoryPointSchema>;

export const PriceHistoryResponseSchema = z.object({
  auctionId: z.number(),
  startingPrice: z.number(),
  currentPrice: z.number(),
  startTime: z.string(),
  originalEndTime: z.string().nullable(),
  endTime: z.string(),
  extensionCount: z.number(),
  totalBidCount: z.number(),
  sampled: z.boolean(),
  points: z.array(PriceHistoryPointSchema),
});
export type PriceHistoryResponse = z.infer<typeof PriceHistoryResponseSchema>;

// --------------------------------------------------
// 5. Saved Searches, Email Preferences & Relist (4a-2 ready)
// --------------------------------------------------
export const SavedSearchItemSchema = z.object({
  id: z.number(),
  label: z.string(),
  queryText: z.string().nullable(),
  categoryId: z.number().nullable(),
  categoryName: z.string().nullable(),
  minPrice: z.number().nullable(),
  maxPrice: z.number().nullable(),
  sortBy: z.string().nullable(),
  useCount: z.number(),
  lastUsedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string().nullable().optional(),
});
export type SavedSearchItem = z.infer<typeof SavedSearchItemSchema>;

export const EmailPreferencesSchema = z.object({
  leaderEndingSoonEmail: z.boolean(),
  watchlistOpeningSoonEmail: z.boolean(),
  newReviewEmail: z.boolean(),
  savedSearchEmail: z.boolean(),
  updatedAt: z.string().nullable().optional(),
});
export type EmailPreferences = z.infer<typeof EmailPreferencesSchema>;

export const RelistAuctionRequestSchema = z.object({
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  startingPrice: z.number().int().positive().optional(),
  bidIncrement: z.number().int().positive().optional(),
  reservePrice: z.number().int().positive().nullable().optional(),
});
export type RelistAuctionRequest = z.infer<typeof RelistAuctionRequestSchema>;

// --------------------------------------------------
// 6. Endpoint → Schema rules cho Đợt 4a
// --------------------------------------------------
export interface EndpointSchemaRule4a {
  method: string;
  pattern: RegExp;
  schema: z.ZodTypeAny;
}

export const ENDPOINT_SCHEMA_RULES_4A: EndpointSchemaRule4a[] = [
  {
    method: "POST",
    pattern: /^\/notifications\/read-all$/,
    schema: ReadAllNotificationsResponseSchema,
  },
  {
    method: "GET",
    pattern: /^\/shops$/,
    schema: createPagedSchema(ShopSummarySchema),
  },
  {
    method: "GET",
    pattern: /^\/shops\/[^/]+\/reviews$/,
    schema: UserReviewsResponseSchema,
  },
  {
    method: "GET",
    pattern: /^\/shops\/[^/]+$/,
    schema: ShopDetailSchema,
  },
  { method: "GET", pattern: /^\/me\/shop$/, schema: ShopDetailSchema },
  { method: "PUT", pattern: /^\/me\/shop$/, schema: ShopDetailSchema },
  {
    method: "POST",
    pattern: /^\/me\/shop\/banner$/,
    schema: ShopBannerResponseSchema,
  },
  {
    method: "PUT",
    pattern: /^\/auctions\/\d+\/watch$/,
    schema: WatchlistToggleResponseSchema,
  },
  {
    method: "DELETE",
    pattern: /^\/auctions\/\d+\/watch$/,
    schema: WatchlistToggleResponseSchema,
  },
  {
    method: "GET",
    pattern: /^\/auctions\/\d+\/price-history$/,
    schema: PriceHistoryResponseSchema,
  },
  {
    method: "GET",
    pattern: /^\/orders\/\d+\/reviews$/,
    schema: OrderReviewsResponseSchema,
  },
  {
    method: "POST",
    pattern: /^\/orders\/\d+\/reviews$/,
    schema: ReviewItemSchema,
  },
  {
    method: "PUT",
    pattern: /^\/reviews\/\d+$/,
    schema: ReviewItemSchema,
  },
  {
    method: "GET",
    pattern: /^\/users\/\d+\/reviews$/,
    schema: UserReviewsResponseSchema,
  },
  {
    method: "GET",
    pattern: /^\/me\/saved-searches$/,
    schema: z.array(SavedSearchItemSchema),
  },
  {
    method: "POST",
    pattern: /^\/me\/saved-searches$/,
    schema: SavedSearchItemSchema,
  },
  {
    method: "POST",
    pattern: /^\/me\/saved-searches\/\d+\/use$/,
    schema: SavedSearchItemSchema,
  },
  {
    method: "GET",
    pattern: /^\/me\/email-preferences$/,
    schema: EmailPreferencesSchema,
  },
  {
    method: "PUT",
    pattern: /^\/me\/email-preferences$/,
    schema: EmailPreferencesSchema,
  },
];
