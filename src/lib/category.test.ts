import { describe, expect, it } from "vitest";
import {
  buildCategoryTree,
  formatProductCategoryLabel,
  getHomepageCategories,
  isLeafCategory,
  isOtherCategory,
  normalizeCustomCategoryName,
  sortCategoriesOtherLast,
} from "@/lib/category";
import { createProductFormSchema } from "@/features/product/schemas";
import { ProductCondition } from "@/types/enums";

describe("category helpers", () => {
  it("detects system Other category by isSystem or slug khac", () => {
    expect(isOtherCategory({ isSystem: true, slug: "other" })).toBe(true);
    expect(isOtherCategory({ isSystem: false, slug: "khac" })).toBe(true);
    expect(isOtherCategory({ isSystem: false, slug: "dong-ho" })).toBe(false);
    expect(isOtherCategory(null)).toBe(false);
  });

  it("sorts system Other category last while preserving original regular order", () => {
    const input = [
      { id: 10, name: "Khác", slug: "khac", isSystem: true },
      { id: 2, name: "Máy ảnh", slug: "may-anh", isSystem: false },
      { id: 1, name: "Đồng hồ", slug: "dong-ho", isSystem: false },
    ];
    const sorted = sortCategoriesOtherLast(input);
    expect(sorted.map((c) => c.id)).toEqual([2, 1, 10]);
  });

  it("builds a 2-level tree with children sorted by displayOrder and Khac last", () => {
    const flat = [
      { id: 10, name: "Khác", slug: "khac", isSystem: true, parentId: null, displayOrder: 0 },
      { id: 2, name: "Công nghệ", slug: "cong-nghe", isSystem: false, parentId: null, displayOrder: 2 },
      { id: 1, name: "Đồng hồ", slug: "dong-ho", isSystem: false, parentId: null, displayOrder: 1 },
      { id: 12, name: "Đồng hồ thông minh", slug: "smartwatch", isSystem: false, parentId: 1, displayOrder: 2 },
      { id: 11, name: "Đồng hồ cơ", slug: "dong-ho-co", isSystem: false, parentId: 1, displayOrder: 1 },
    ];
    const tree = buildCategoryTree(flat);
    expect(tree.map((p) => p.id)).toEqual([1, 2, 10]);
    expect(tree[0].children.map((c) => c.id)).toEqual([11, 12]);
    expect(tree[2].children).toEqual([]);
  });

  it("selects 5 hottest non-system parents + Khac at #6 for homepage", () => {
    const flat = [
      { id: 1, name: "A", slug: "a", parentId: null, displayOrder: 1, activeAuctionCount: 2 },
      { id: 2, name: "B", slug: "b", parentId: null, displayOrder: 2, activeAuctionCount: 8 },
      { id: 3, name: "C", slug: "c", parentId: null, displayOrder: 3, activeAuctionCount: 0 },
      { id: 4, name: "D", slug: "d", parentId: null, displayOrder: 4, activeAuctionCount: 5 },
      { id: 5, name: "E", slug: "e", parentId: null, displayOrder: 5, activeAuctionCount: 5 },
      { id: 6, name: "F", slug: "f", parentId: null, displayOrder: 6, activeAuctionCount: 1 },
      { id: 7, name: "G", slug: "g", parentId: null, displayOrder: 7, activeAuctionCount: 0 },
      { id: 10, name: "Khác", slug: "khac", isSystem: true, parentId: null, displayOrder: 999, activeAuctionCount: 0 },
      { id: 11, name: "Child A1", slug: "a1", parentId: 1, displayOrder: 1, activeAuctionCount: 99 },
    ];
    const top6 = getHomepageCategories(flat, 6);
    expect(top6).toHaveLength(6);
    expect(top6.map((c) => c.id)).toEqual([2, 4, 5, 1, 6, 10]);
  });

  it("identifies leaf categories correctly", () => {
    const all = [
      { id: 1, slug: "dong-ho", parentId: null, isSystem: false },
      { id: 11, slug: "dong-ho-co", parentId: 1, isSystem: false },
      { id: 2, slug: "sach", parentId: null, isSystem: false },
      { id: 10, slug: "khac", parentId: null, isSystem: true },
    ];
    expect(isLeafCategory(all[0], all)).toBe(false);
    expect(isLeafCategory(all[1], all)).toBe(true);
    expect(isLeafCategory(all[2], all)).toBe(true);
    expect(isLeafCategory(all[3], all)).toBe(true);
  });

  it("normalizes and formats product category label", () => {
    expect(normalizeCustomCategoryName("  Đàn   hạc  cổ  ")).toBe("Đàn hạc cổ");
    expect(formatProductCategoryLabel("Khác", "  Đàn hạc cổ  ")).toBe(
      "Khác · Đàn hạc cổ"
    );
    expect(formatProductCategoryLabel("Khác", null)).toBe("Khác");
    expect(formatProductCategoryLabel("Khác", "   ")).toBe("Khác");
    expect(formatProductCategoryLabel("Đồng hồ", null)).toBe("Đồng hồ");
  });
});

describe("createProductFormSchema customCategoryName & leaf validation", () => {
  const categories = [
    { id: 1, slug: "dong-ho", isSystem: false, parentId: null },
    { id: 11, slug: "dong-ho-co", isSystem: false, parentId: 1 },
    { id: 10, slug: "khac", isSystem: true, parentId: null },
  ];
  const schema = createProductFormSchema(categories);
  const baseValues = {
    title: "Sản phẩm thử nghiệm",
    condition: ProductCondition.LIKE_NEW,
    description: "Mô tả chi tiết sản phẩm đấu giá dài hơn 10 ký tự.",
  };

  it("rejects parent category that has children", () => {
    const res = schema.safeParse({
      ...baseValues,
      categoryId: 1,
      customCategoryName: "",
    });
    expect(res.success).toBe(false);
  });

  it("allows empty customCategoryName for regular leaf categories", () => {
    const res = schema.safeParse({
      ...baseValues,
      categoryId: 11,
      customCategoryName: "",
    });
    expect(res.success).toBe(true);
  });

  it("requires customCategoryName of 2-100 chars when Other category is selected", () => {
    const emptyRes = schema.safeParse({
      ...baseValues,
      categoryId: 10,
      customCategoryName: "   ",
    });
    expect(emptyRes.success).toBe(false);

    const shortRes = schema.safeParse({
      ...baseValues,
      categoryId: 10,
      customCategoryName: "A",
    });
    expect(shortRes.success).toBe(false);

    const longRes = schema.safeParse({
      ...baseValues,
      categoryId: 10,
      customCategoryName: "a".repeat(101),
    });
    expect(longRes.success).toBe(false);

    const validRes = schema.safeParse({
      ...baseValues,
      categoryId: 10,
      customCategoryName: "Đồ sưu tầm cổ",
    });
    expect(validRes.success).toBe(true);
  });
});
