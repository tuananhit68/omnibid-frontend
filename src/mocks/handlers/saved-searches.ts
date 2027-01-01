import type { SavedSearchItem } from "@/lib/api/contract";
import { UserRole } from "@/types/enums";
import { generateSavedSearchLabel } from "@/features/saved-search/utils";
import { requireMockAuth } from "../auth";
import { getMockDb, mockNowIso } from "../db";
import { mockError } from "../errors";

const MAX_SAVED_SEARCHES_PER_USER = 10;
let nextSavedSearchId = 200;

const SAVED_SEARCHES_BY_USER = new Map<number, SavedSearchItem[]>([
  [
    3,
    [
      {
        id: 101,
        label: "Đồng hồ cơ · Dưới 6tr · Uy tín cao",
        queryText: "Đồng hồ",
        categoryId: 16,
        categoryName: "Đồng hồ",
        minPrice: null,
        maxPrice: 6_000_000,
        sortBy: "sellerRating,desc",
        useCount: 3,
        lastUsedAt: new Date(Date.now() - 3600_000).toISOString(),
        createdAt: new Date(Date.now() - 24 * 3600_000).toISOString(),
        updatedAt: new Date(Date.now() - 3600_000).toISOString(),
      },
      {
        id: 102,
        label: "Máy ảnh · Giá tăng",
        queryText: "Máy ảnh",
        categoryId: 15,
        categoryName: "Máy ảnh",
        minPrice: null,
        maxPrice: null,
        sortBy: "currentPrice,asc",
        useCount: 1,
        lastUsedAt: null,
        createdAt: new Date(Date.now() - 48 * 3600_000).toISOString(),
        updatedAt: new Date(Date.now() - 48 * 3600_000).toISOString(),
      },
    ],
  ],
]);

export function handleGetMySavedSearches(
  authHeader: string | undefined
): SavedSearchItem[] {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const list = SAVED_SEARCHES_BY_USER.get(user.id) ?? [];
  return [...list].sort((a, b) => {
    const aTime = Date.parse(a.lastUsedAt ?? a.createdAt);
    const bTime = Date.parse(b.lastUsedAt ?? b.createdAt);
    return bTime - aTime;
  });
}

export function handleCreateSavedSearch(
  authHeader: string | undefined,
  body: Record<string, unknown>
): SavedSearchItem {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const db = getMockDb();
  const list = SAVED_SEARCHES_BY_USER.get(user.id) ?? [];

  if (list.length >= MAX_SAVED_SEARCHES_PER_USER) {
    throw mockError("SAVED_SEARCH_LIMIT_EXCEEDED");
  }

  const queryText =
    typeof body.queryText === "string" ? body.queryText.trim() || null : null;
  const categoryId =
    typeof body.categoryId === "number" ? body.categoryId : null;
  const categoryName = categoryId
    ? (db.categories.find((c) => c.id === categoryId)?.name ?? null)
    : null;
  const minPrice =
    typeof body.minPrice === "number" && body.minPrice >= 0
      ? Math.floor(body.minPrice)
      : null;
  const maxPrice =
    typeof body.maxPrice === "number" && body.maxPrice >= 0
      ? Math.floor(body.maxPrice)
      : null;
  const sortBy =
    typeof body.sortBy === "string" ? body.sortBy.trim() || null : null;

  const label =
    typeof body.label === "string" && body.label.trim().length > 0
      ? body.label.trim().slice(0, 100)
      : generateSavedSearchLabel({
          queryText,
          categoryId,
          categoryName,
          minPrice,
          maxPrice,
          sortBy,
        });

  const nowIso = mockNowIso();
  const created: SavedSearchItem = {
    id: nextSavedSearchId++,
    label,
    queryText,
    categoryId,
    categoryName,
    minPrice,
    maxPrice,
    sortBy,
    useCount: 0,
    lastUsedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  SAVED_SEARCHES_BY_USER.set(user.id, [created, ...list]);
  return created;
}

export function handleUseSavedSearch(
  id: number,
  authHeader: string | undefined
): SavedSearchItem {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const list = SAVED_SEARCHES_BY_USER.get(user.id) ?? [];
  const item = list.find((s) => s.id === id);
  if (!item) {
    throw mockError("NOT_FOUND", "Không tìm thấy bộ lọc tìm kiếm");
  }
  const nowIso = mockNowIso();
  item.useCount += 1;
  item.lastUsedAt = nowIso;
  item.updatedAt = nowIso;
  return { ...item };
}

export function handleDeleteSavedSearch(
  id: number,
  authHeader: string | undefined
): null {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const list = SAVED_SEARCHES_BY_USER.get(user.id) ?? [];
  const exists = list.some((s) => s.id === id);
  if (!exists) {
    throw mockError("NOT_FOUND", "Không tìm thấy bộ lọc tìm kiếm");
  }
  SAVED_SEARCHES_BY_USER.set(
    user.id,
    list.filter((s) => s.id !== id)
  );
  return null;
}
