export interface SavedSearchCriteria {
  queryText?: string | null;
  categoryId?: number | null;
  categoryName?: string | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  sortBy?: string | null;
}

export function formatCompactPrice(amount: number): string {
  if (amount >= 1_000_000_000) {
    const val = amount / 1_000_000_000;
    return `${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1).replace(".", ",")} tỷ`;
  }
  if (amount >= 1_000_000) {
    const val = amount / 1_000_000;
    return `${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1).replace(".", ",")}tr`;
  }
  if (amount >= 1_000) {
    return `${Math.round(amount / 1_000)}k`;
  }
  return `${Math.round(amount)}₫`;
}

export function formatSavedSearchPriceRange(
  minPrice?: number | null,
  maxPrice?: number | null
): string | null {
  const hasMin = minPrice !== undefined && minPrice !== null && minPrice > 0;
  const hasMax = maxPrice !== undefined && maxPrice !== null && maxPrice > 0;
  if (hasMin && hasMax) {
    return `${formatCompactPrice(minPrice)} – ${formatCompactPrice(maxPrice)}`;
  }
  if (hasMax) {
    return `Dưới ${formatCompactPrice(maxPrice)}`;
  }
  if (hasMin) {
    return `Từ ${formatCompactPrice(minPrice)}`;
  }
  return null;
}

export function formatSavedSearchSortLabel(
  sortBy?: string | null
): string | null {
  switch (sortBy) {
    case "sellerRating,desc":
      return "Uy tín cao";
    case "currentPrice,asc":
      return "Giá tăng";
    case "currentPrice,desc":
      return "Giá giảm";
    case "createdAt,desc":
      return "Mới nhất";
    case "endTime,asc":
      return "Sắp kết thúc";
    default:
      return null;
  }
}

export function hasSaveableSearchCriteria(
  criteria: SavedSearchCriteria
): boolean {
  const hasQuery = Boolean(criteria.queryText && criteria.queryText.trim());
  const hasCategory =
    criteria.categoryId !== undefined && criteria.categoryId !== null;
  const hasMin =
    criteria.minPrice !== undefined &&
    criteria.minPrice !== null &&
    criteria.minPrice > 0;
  const hasMax =
    criteria.maxPrice !== undefined &&
    criteria.maxPrice !== null &&
    criteria.maxPrice > 0;
  return hasQuery || hasCategory || hasMin || hasMax;
}

export function generateSavedSearchLabel(
  criteria: SavedSearchCriteria
): string {
  const parts: string[] = [];

  const trimmedQuery = criteria.queryText?.trim();
  if (trimmedQuery) {
    parts.push(trimmedQuery);
  }
  if (criteria.categoryName?.trim()) {
    parts.push(criteria.categoryName.trim());
  } else if (criteria.categoryId !== undefined && criteria.categoryId !== null) {
    parts.push(`Danh mục #${criteria.categoryId}`);
  }

  const pricePart = formatSavedSearchPriceRange(
    criteria.minPrice,
    criteria.maxPrice
  );
  if (pricePart) {
    parts.push(pricePart);
  }

  const sortPart = formatSavedSearchSortLabel(criteria.sortBy);
  if (sortPart && criteria.sortBy !== "endTime,asc") {
    parts.push(sortPart);
  }

  const combined = parts.join(" · ");
  return combined.length > 0 ? combined.slice(0, 100) : "Bộ lọc tìm kiếm";
}

export function buildSavedSearchUrl(criteria: SavedSearchCriteria): string {
  const params = new URLSearchParams();
  const trimmed = criteria.queryText?.trim();
  if (trimmed) params.set("keyword", trimmed);
  if (criteria.categoryId !== undefined && criteria.categoryId !== null) {
    params.set("categoryId", String(criteria.categoryId));
  }
  if (
    criteria.minPrice !== undefined &&
    criteria.minPrice !== null &&
    criteria.minPrice > 0
  ) {
    params.set("minPrice", String(Math.floor(criteria.minPrice)));
  }
  if (
    criteria.maxPrice !== undefined &&
    criteria.maxPrice !== null &&
    criteria.maxPrice > 0
  ) {
    params.set("maxPrice", String(Math.floor(criteria.maxPrice)));
  }
  if (criteria.sortBy && criteria.sortBy.trim()) {
    params.set("sort", criteria.sortBy.trim());
  }

  const qs = params.toString();
  return qs ? `/auctions?${qs}` : "/auctions";
}
