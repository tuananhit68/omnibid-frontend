/**
 * OmniBid v4 — Hợp đồng DTO bổ sung cho Đợt 4c (4c-1 & 4c-2):
 * Admin Shops, Admin Reviews, Report SHOP/REVIEW targets, Admin Dashboard,
 * Admin Anomalies, và Admin Audit Logs.
 */
import { z } from "zod";
import {
  AnomalySeverity,
  AnomalyType,
  AuctionStatus,
  ReportResolveAction,
  ReportTargetType,
  UserStatus,
} from "@/types/enums";
import { ReviewRoleSchema, SellerTierSchema } from "./contract-4a";

function createPagedSchema4c<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.object({
    content: z.array(itemSchema),
    page: z.number(),
    size: z.number(),
    totalElements: z.number(),
    totalPages: z.number(),
  });
}

const UserStatusSchema4c = z.enum([UserStatus.ACTIVE, UserStatus.BANNED]);
const AuctionStatusSchema4c = z.enum([
  AuctionStatus.SCHEDULED,
  AuctionStatus.ACTIVE,
  AuctionStatus.ENDED,
  AuctionStatus.UNSOLD,
  AuctionStatus.CANCELLED,
]);

// --------------------------------------------------
// 1. Enums 4c
// --------------------------------------------------
export const ReportTargetTypeSchema = z.enum([
  ReportTargetType.PRODUCT,
  ReportTargetType.USER,
  ReportTargetType.ORDER,
  ReportTargetType.SHOP,
  ReportTargetType.REVIEW,
]);

export const ReportResolveActionSchema = z.enum([
  ReportResolveAction.NONE,
  ReportResolveAction.HIDE_REVIEW,
  ReportResolveAction.DEACTIVATE_SHOP,
  ReportResolveAction.HIDE_PRODUCT,
]);

export const AnomalyTypeSchema = z.enum([
  AnomalyType.RAPID_PRICE_SPIKE,
  AnomalyType.HEAVY_EXTENSION,
  AnomalyType.BIDDER_CONCENTRATION,
  AnomalyType.FREQUENT_CANCEL_OR_RELIST,
]);

export const AnomalySeveritySchema = z.enum([
  AnomalySeverity.LOW,
  AnomalySeverity.MEDIUM,
  AnomalySeverity.HIGH,
]);

// --------------------------------------------------
// 2. Report Target Extensions (SHOP & REVIEW)
// --------------------------------------------------
export const ReportShopTargetSchema = z.object({
  id: z.number(),
  shopName: z.string(),
  slug: z.string(),
  ownerId: z.number(),
  isActive: z.boolean(),
});
export type ReportShopTarget = z.infer<typeof ReportShopTargetSchema>;

export const ReportReviewTargetSchema = z.object({
  id: z.number(),
  orderId: z.number(),
  reviewerId: z.number(),
  reviewerName: z.string().nullish(),
  revieweeId: z.number(),
  reviewRole: ReviewRoleSchema,
  rating: z.number(),
  comment: z.string().nullish(),
  isHidden: z.boolean(),
});
export type ReportReviewTarget = z.infer<typeof ReportReviewTargetSchema>;

// --------------------------------------------------
// 3. Admin Shops & Reviews (Đợt 4c-1)
// --------------------------------------------------
export const AdminShopItemSchema = z.object({
  id: z.number(),
  ownerId: z.number(),
  ownerName: z.string().nullish(),
  ownerEmail: z.string().nullish(),
  ownerStatus: UserStatusSchema4c.nullish(),
  ownerWarningCount: z.number(),
  shopName: z.string(),
  slug: z.string(),
  ratingAvg: z.number(),
  ratingCount: z.number(),
  weightedScore: z.number(),
  completedOrdersCount: z.number(),
  sellerTier: SellerTierSchema,
  isActive: z.boolean(),
  deactivatedReason: z.string().nullish(),
  deactivatedAt: z.string().nullish(),
  createdAt: z.string(),
});
export type AdminShopItem = z.infer<typeof AdminShopItemSchema>;

export const AdminShopDetailSchema = AdminShopItemSchema.extend({
  description: z.string().nullish(),
  bannerUrl: z.string().nullish(),
  openAuctionCount: z.number(),
});
export type AdminShopDetail = z.infer<typeof AdminShopDetailSchema>;

export const AdminReviewItemSchema = z.object({
  id: z.number(),
  orderId: z.number(),
  reviewerId: z.number(),
  reviewerName: z.string().nullish(),
  revieweeId: z.number(),
  revieweeName: z.string().nullish(),
  reviewRole: ReviewRoleSchema,
  rating: z.number(),
  comment: z.string().nullish(),
  editedAt: z.string().nullish(),
  isHidden: z.boolean(),
  hiddenReason: z.string().nullish(),
  createdAt: z.string(),
  updatedAt: z.string().nullish(),
});
export type AdminReviewItem = z.infer<typeof AdminReviewItemSchema>;

// --------------------------------------------------
// 4. Admin Dashboard, Anomalies & Audit Logs (Đợt 4c-2 ready)
// --------------------------------------------------
export const AdminDashboardSummarySchema = z.object({
  newUsers: z.number(),
  activeAuctionsNow: z.number(),
  auctionsCreated: z.number(),
  auctionsEnded: z.number(),
  auctionsUnsold: z.number(),
  ordersCreated: z.number(),
  ordersCompleted: z.number(),
  ordersExpired: z.number(),
  ordersCancelled: z.number(),
  completedGmv: z.number(),
  avgOrderValue: z.number(),
  paymentSuccessRate: z.number(),
  unsoldRate: z.number(),
  pendingReportsNow: z.number(),
  deactivatedShopsNow: z.number(),
  hiddenReviewsNow: z.number(),
  newReviews: z.number(),
});
export type AdminDashboardSummary = z.infer<typeof AdminDashboardSummarySchema>;

export const AdminDashboardDailyPointSchema = z.object({
  date: z.string(),
  newUsers: z.number(),
  auctionsCreated: z.number(),
  bidsPlaced: z.number(),
  ordersCompleted: z.number(),
  gmv: z.number(),
});
export type AdminDashboardDailyPoint = z.infer<
  typeof AdminDashboardDailyPointSchema
>;

export const AdminDashboardTopCategorySchema = z.object({
  categoryId: z.number(),
  categoryName: z.string(),
  auctionCount: z.number(),
  completedOrderCount: z.number(),
  gmv: z.number(),
});
export type AdminDashboardTopCategory = z.infer<
  typeof AdminDashboardTopCategorySchema
>;

export const AdminDashboardTopShopSchema = z.object({
  shopId: z.number(),
  shopName: z.string(),
  slug: z.string(),
  sellerTier: SellerTierSchema,
  ratingAvg: z.number(),
  ratingCount: z.number(),
  weightedScore: z.number(),
  completedOrdersCount: z.number(),
});
export type AdminDashboardTopShop = z.infer<typeof AdminDashboardTopShopSchema>;

export const AdminDashboardResponseSchema = z.object({
  from: z.string(),
  to: z.string(),
  timezone: z.string(),
  summary: AdminDashboardSummarySchema,
  dailySeries: z.array(AdminDashboardDailyPointSchema),
  topCategories: z.array(AdminDashboardTopCategorySchema),
  topShops: z.array(AdminDashboardTopShopSchema),
});
export type AdminDashboardResponse = z.infer<
  typeof AdminDashboardResponseSchema
>;

export const AdminAnomalySignalSchema = z.object({
  type: AnomalyTypeSchema,
  severity: AnomalySeveritySchema,
  label: z.string(),
  detail: z.string(),
});
export type AdminAnomalySignal = z.infer<typeof AdminAnomalySignalSchema>;

export const AdminAnomalyItemSchema = z.object({
  auctionId: z.number(),
  productId: z.number(),
  productTitle: z.string(),
  sellerId: z.number(),
  sellerName: z.string().nullish(),
  status: AuctionStatusSchema4c,
  startPrice: z.number(),
  currentPrice: z.number(),
  bidCount: z.number(),
  extensionCount: z.number(),
  endTime: z.string(),
  severity: AnomalySeveritySchema,
  score: z.number(),
  signals: z.array(AdminAnomalySignalSchema),
});
export type AdminAnomalyItem = z.infer<typeof AdminAnomalyItemSchema>;

export const AdminAnomaliesResponseSchema = z.object({
  generatedAt: z.string(),
  totalFlagged: z.number(),
  highCount: z.number(),
  mediumCount: z.number(),
  lowCount: z.number(),
  items: z.array(AdminAnomalyItemSchema),
});
export type AdminAnomaliesResponse = z.infer<
  typeof AdminAnomaliesResponseSchema
>;

export const AdminAuditLogItemSchema = z.object({
  id: z.number(),
  adminId: z.number(),
  adminName: z.string().nullish(),
  adminEmail: z.string().nullish(),
  action: z.string(),
  targetType: z.string(),
  targetId: z.number().nullish(),
  detail: z.string().nullish(),
  createdAt: z.string(),
});
export type AdminAuditLogItem = z.infer<typeof AdminAuditLogItemSchema>;

// --------------------------------------------------
// 5. Endpoint → Schema rules cho Đợt 4c
// --------------------------------------------------
export interface EndpointSchemaRuleAdmin4c {
  method: string;
  pattern: RegExp;
  schema: z.ZodTypeAny;
}

export const ENDPOINT_SCHEMA_RULES_ADMIN_4C: EndpointSchemaRuleAdmin4c[] = [
  {
    method: "GET",
    pattern: /^\/admin\/shops$/,
    schema: createPagedSchema4c(AdminShopItemSchema),
  },
  {
    method: "GET",
    pattern: /^\/admin\/shops\/\d+$/,
    schema: AdminShopDetailSchema,
  },
  {
    method: "POST",
    pattern: /^\/admin\/shops\/\d+\/deactivate$/,
    schema: AdminShopDetailSchema,
  },
  {
    method: "POST",
    pattern: /^\/admin\/shops\/\d+\/reactivate$/,
    schema: AdminShopDetailSchema,
  },
  {
    method: "GET",
    pattern: /^\/admin\/reviews$/,
    schema: createPagedSchema4c(AdminReviewItemSchema),
  },
  {
    method: "POST",
    pattern: /^\/admin\/reviews\/\d+\/hide$/,
    schema: AdminReviewItemSchema,
  },
  {
    method: "POST",
    pattern: /^\/admin\/reviews\/\d+\/restore$/,
    schema: AdminReviewItemSchema,
  },
  {
    method: "GET",
    pattern: /^\/admin\/dashboard$/,
    schema: AdminDashboardResponseSchema,
  },
  {
    method: "GET",
    pattern: /^\/admin\/anomalies$/,
    schema: AdminAnomaliesResponseSchema,
  },
  {
    method: "GET",
    pattern: /^\/admin\/audit-logs$/,
    schema: createPagedSchema4c(AdminAuditLogItemSchema),
  },
];
