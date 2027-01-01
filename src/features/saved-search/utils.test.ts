// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  buildSavedSearchUrl,
  generateSavedSearchLabel,
  hasSaveableSearchCriteria,
} from "./utils";
import {
  GUEST_SAVED_SEARCHES_KEY,
  MAX_GUEST_SAVED_SEARCHES,
  readGuestSavedSearches,
  removeGuestSavedSearch,
  saveGuestSavedSearch,
  touchGuestSavedSearch,
} from "./local-storage";

describe("saved-search utils", () => {
  it("builds /auctions URL with clean query params", () => {
    expect(
      buildSavedSearchUrl({
        queryText: "  Máy ảnh  ",
        categoryId: 15,
        minPrice: 1_000_000,
        maxPrice: 5_000_000,
        sortBy: "sellerRating,desc",
      })
    ).toBe(
      "/auctions?keyword=M%C3%A1y+%E1%BA%A3nh&categoryId=15&minPrice=1000000&maxPrice=5000000&sort=sellerRating%2Cdesc"
    );

    expect(buildSavedSearchUrl({})).toBe("/auctions");
  });

  it("generates concise Vietnamese summary labels", () => {
    expect(
      generateSavedSearchLabel({
        queryText: "Máy ảnh",
        maxPrice: 5_000_000,
        sortBy: "sellerRating,desc",
      })
    ).toBe("Máy ảnh · Dưới 5tr · Uy tín cao");

    expect(
      generateSavedSearchLabel({
        categoryName: "Đồng hồ",
        minPrice: 2_000_000,
        maxPrice: 8_000_000,
        sortBy: "endTime,asc",
      })
    ).toBe("Đồng hồ · 2tr – 8tr");

    expect(generateSavedSearchLabel({})).toBe("Bộ lọc tìm kiếm");
  });

  it("detects whether criteria has at least one saveable filter", () => {
    expect(hasSaveableSearchCriteria({})).toBe(false);
    expect(hasSaveableSearchCriteria({ queryText: "   " })).toBe(false);
    expect(hasSaveableSearchCriteria({ sortBy: "sellerRating,desc" })).toBe(
      false
    );
    expect(hasSaveableSearchCriteria({ queryText: "watch" })).toBe(true);
    expect(hasSaveableSearchCriteria({ categoryId: 2 })).toBe(true);
    expect(hasSaveableSearchCriteria({ maxPrice: 500_000 })).toBe(true);
  });
});

describe("guest saved searches localStorage", () => {
  beforeEach(() => {
    window.localStorage.removeItem(GUEST_SAVED_SEARCHES_KEY);
  });

  it("caps stored items at MAX_GUEST_SAVED_SEARCHES (5) and keeps newest first", () => {
    for (let i = 1; i <= 7; i++) {
      saveGuestSavedSearch({ queryText: `Item ${i}` });
    }

    const stored = readGuestSavedSearches();
    expect(stored).toHaveLength(MAX_GUEST_SAVED_SEARCHES);
    expect(stored.map((s) => s.queryText)).toEqual([
      "Item 7",
      "Item 6",
      "Item 5",
      "Item 4",
      "Item 3",
    ]);
  });

  it("deduplicates identical criteria, supports touch and remove", () => {
    saveGuestSavedSearch({ queryText: "Đồng hồ", maxPrice: 5_000_000 });
    saveGuestSavedSearch({ queryText: "Máy ảnh" });
    saveGuestSavedSearch({
      queryText: "Đồng hồ",
      maxPrice: 5_000_000,
      label: "Đồng hồ giá tốt",
    });

    let list = readGuestSavedSearches();
    expect(list).toHaveLength(2);
    expect(list[0].label).toBe("Đồng hồ giá tốt");

    const secondId = list[1].id;
    list = touchGuestSavedSearch(secondId);
    expect(list[0].id).toBe(secondId);
    expect(list[0].useCount).toBe(1);

    list = removeGuestSavedSearch(secondId);
    expect(list).toHaveLength(1);
    expect(list[0].queryText).toBe("Đồng hồ");
  });
});
