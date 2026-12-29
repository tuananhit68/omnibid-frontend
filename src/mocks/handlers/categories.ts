import type { Category, Page } from "@/lib/api/contract";
import { sortCategoriesOtherLast } from "@/lib/category";
import { AuctionStatus, ProductStatus } from "@/types/enums";
import { getMockDb } from "../db";

export function paginate<T>(items: T[], page: number, size: number): Page<T> {
  const safePage = Number.isFinite(page) && page >= 0 ? page : 0;
  const safeSize = Number.isFinite(size) && size > 0 ? Math.min(size, 100) : 10;
  const start = safePage * safeSize;
  const content = items.slice(start, start + safeSize);
  return {
    content,
    page: safePage,
    size: safeSize,
    totalElements: items.length,
    totalPages: Math.max(1, Math.ceil(items.length / safeSize)),
  };
}

/**
 * Đếm số phiên đấu giá đang mở (ACTIVE hoặc SCHEDULED, sản phẩm không HIDDEN)
 * thuộc chính danh mục này hoặc bất kỳ danh mục con nào của nó.
 */
export function computeCategoryActiveAuctionCount(categoryId: number): number {
  const db = getMockDb();
  const includedIds = new Set<number>([categoryId]);
  for (const cat of db.categories) {
    if (cat.parentId === categoryId) {
      includedIds.add(cat.id);
    }
  }

  let count = 0;
  for (const auction of db.auctions) {
    if (
      auction.status !== AuctionStatus.ACTIVE &&
      auction.status !== AuctionStatus.SCHEDULED
    ) {
      continue;
    }
    const product = db.products.find((p) => p.id === auction.productId);
    if (!product || product.status === ProductStatus.HIDDEN) continue;
    if (includedIds.has(product.categoryId)) {
      count += 1;
    }
  }
  return count;
}

export function handleGetCategories(params: URLSearchParams): Page<Category> {
  const db = getMockDb();
  const keyword = (params.get("keyword") ?? "").trim().toLowerCase();
  const page = Number(params.get("page") ?? "0");
  const size = Number(params.get("size") ?? "100");

  let items = db.categories.map((c) => ({
    ...c,
    parentId: c.parentId ?? null,
    displayOrder: c.displayOrder ?? 0,
    activeAuctionCount: computeCategoryActiveAuctionCount(c.id),
  }));

  if (keyword) {
    items = items.filter(
      (c) =>
        c.name.toLowerCase().includes(keyword) ||
        c.slug.toLowerCase().includes(keyword)
    );
  }

  items.sort((a, b) => {
    const orderDiff = (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
    if (orderDiff !== 0) return orderDiff;
    return a.name.localeCompare(b.name, "vi");
  });
  items = sortCategoriesOtherLast(items);
  return paginate(items, page, size);
}
