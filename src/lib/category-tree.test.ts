import { describe, expect, it } from "vitest";
import {
  buildCategoryTree,
  filterCategoryTree,
  findCategoryAncestorIds,
  normalizeViText,
  type CategoryTreeItem,
} from "./category-tree";

const SAMPLE_CATEGORIES: CategoryTreeItem[] = [
  { id: 1, name: "Đồ điện tử", parentId: null, displayOrder: 1 },
  { id: 2, name: "Điện thoại", parentId: 1, displayOrder: 1 },
  { id: 3, name: "Máy tính bảng", parentId: 1, displayOrder: 2 },
  { id: 4, name: "Thời trang", parentId: null, displayOrder: 2 },
  { id: 5, name: "Đồng hồ cơ", parentId: 4, displayOrder: 1 },
  { id: 99, name: "Khác", slug: "khac", isSystem: true, parentId: null, displayOrder: 999 },
];

describe("category-tree utils", () => {
  it("normalizes Vietnamese text stripping diacritics and đ/Đ", () => {
    expect(normalizeViText("Điện thoại & Đồng hồ")).toBe("dien thoai & dong ho");
    expect(normalizeViText("  Đồ   Điện   Tử  ")).toBe("do dien tu");
  });

  it("builds multi-level tree with system 'Khác' always at the end", () => {
    const tree = buildCategoryTree(SAMPLE_CATEGORIES);
    expect(tree.map((n) => n.item.id)).toEqual([1, 4, 99]);
    expect(tree[0].children.map((c) => c.item.id)).toEqual([2, 3]);
    expect(tree[1].children.map((c) => c.item.id)).toEqual([5]);
  });

  it("auto-expands parent when a child matches accent-insensitive keyword", () => {
    const tree = buildCategoryTree(SAMPLE_CATEGORIES);
    const { nodes, autoExpandedIds } = filterCategoryTree(tree, "dien thoai");

    expect(nodes).toHaveLength(1);
    expect(nodes[0].item.id).toBe(1);
    expect(nodes[0].children.map((c) => c.item.id)).toEqual([2]);
    expect(autoExpandedIds.has(1)).toBe(true);
  });

  it("keeps all children when a parent category matches the keyword", () => {
    const tree = buildCategoryTree(SAMPLE_CATEGORIES);
    const { nodes, autoExpandedIds } = filterCategoryTree(tree, "do dien tu");

    expect(nodes).toHaveLength(1);
    expect(nodes[0].item.id).toBe(1);
    expect(nodes[0].children.map((c) => c.item.id)).toEqual([2, 3]);
    expect(autoExpandedIds.has(1)).toBe(true);
  });

  it("finds ancestor IDs for pre-expanding selected child", () => {
    const ancestors = findCategoryAncestorIds(SAMPLE_CATEGORIES, 2);
    expect(Array.from(ancestors)).toEqual([1]);
    expect(Array.from(findCategoryAncestorIds(SAMPLE_CATEGORIES, 1))).toEqual([]);
  });
});
