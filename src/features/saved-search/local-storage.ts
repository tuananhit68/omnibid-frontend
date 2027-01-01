import { generateSavedSearchLabel, type SavedSearchCriteria } from "./utils";

export const GUEST_SAVED_SEARCHES_KEY = "omnibid_guest_saved_searches_v1";
export const MAX_GUEST_SAVED_SEARCHES = 5;
export const GUEST_SAVED_SEARCHES_EVENT = "omnibid:guest-saved-searches-changed";

export interface GuestSavedSearch {
  id: string;
  label: string;
  queryText: string | null;
  categoryId: number | null;
  categoryName: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  sortBy: string | null;
  useCount: number;
  lastUsedAt: string | null;
  createdAt: string;
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function notifyChange(): void {
  if (!isBrowser()) return;
  window.dispatchEvent(new Event(GUEST_SAVED_SEARCHES_EVENT));
}

export function readGuestSavedSearches(): GuestSavedSearch[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(GUEST_SAVED_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is GuestSavedSearch =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as GuestSavedSearch).id === "string" &&
          typeof (item as GuestSavedSearch).label === "string"
      )
      .slice(0, MAX_GUEST_SAVED_SEARCHES);
  } catch {
    return [];
  }
}

function writeGuestSavedSearches(items: GuestSavedSearch[]): GuestSavedSearch[] {
  const capped = items.slice(0, MAX_GUEST_SAVED_SEARCHES);
  if (isBrowser()) {
    try {
      window.localStorage.setItem(
        GUEST_SAVED_SEARCHES_KEY,
        JSON.stringify(capped)
      );
      notifyChange();
    } catch {
      // Bỏ qua lỗi quota / private mode
    }
  }
  return capped;
}

export function saveGuestSavedSearch(
  input: SavedSearchCriteria & { label?: string }
): GuestSavedSearch[] {
  const existing = readGuestSavedSearches();
  const nowIso = new Date().toISOString();
  const normalizedQuery = input.queryText?.trim() || null;
  const normalizedCat = input.categoryId ?? null;
  const normalizedMin =
    input.minPrice !== undefined && input.minPrice !== null && input.minPrice > 0
      ? Math.floor(input.minPrice)
      : null;
  const normalizedMax =
    input.maxPrice !== undefined && input.maxPrice !== null && input.maxPrice > 0
      ? Math.floor(input.maxPrice)
      : null;
  const normalizedSort = input.sortBy?.trim() || null;

  const label =
    input.label?.trim() ||
    generateSavedSearchLabel({
      queryText: normalizedQuery,
      categoryId: normalizedCat,
      categoryName: input.categoryName,
      minPrice: normalizedMin,
      maxPrice: normalizedMax,
      sortBy: normalizedSort,
    });

  const duplicateIdx = existing.findIndex(
    (item) =>
      item.queryText === normalizedQuery &&
      item.categoryId === normalizedCat &&
      item.minPrice === normalizedMin &&
      item.maxPrice === normalizedMax &&
      item.sortBy === normalizedSort
  );

  const nextItem: GuestSavedSearch = {
    id:
      duplicateIdx >= 0
        ? existing[duplicateIdx].id
        : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    label: label.slice(0, 100),
    queryText: normalizedQuery,
    categoryId: normalizedCat,
    categoryName: input.categoryName?.trim() || null,
    minPrice: normalizedMin,
    maxPrice: normalizedMax,
    sortBy: normalizedSort,
    useCount: duplicateIdx >= 0 ? existing[duplicateIdx].useCount + 1 : 0,
    lastUsedAt: nowIso,
    createdAt: duplicateIdx >= 0 ? existing[duplicateIdx].createdAt : nowIso,
  };

  const withoutDup = existing.filter((_, idx) => idx !== duplicateIdx);
  return writeGuestSavedSearches([nextItem, ...withoutDup]);
}

export function touchGuestSavedSearch(id: string): GuestSavedSearch[] {
  const existing = readGuestSavedSearches();
  const target = existing.find((item) => item.id === id);
  if (!target) return existing;
  const updated: GuestSavedSearch = {
    ...target,
    useCount: target.useCount + 1,
    lastUsedAt: new Date().toISOString(),
  };
  return writeGuestSavedSearches([
    updated,
    ...existing.filter((item) => item.id !== id),
  ]);
}

export function removeGuestSavedSearch(id: string): GuestSavedSearch[] {
  const existing = readGuestSavedSearches();
  return writeGuestSavedSearches(existing.filter((item) => item.id !== id));
}
