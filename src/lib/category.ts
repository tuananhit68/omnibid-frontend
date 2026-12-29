export interface CategoryLike {
  id?: number;
  isSystem?: boolean;
  slug?: string | null;
  name?: string | null;
  parentId?: number | null;
  displayOrder?: number;
  activeAuctionCount?: number;
}

export type CategoryTreeNode<T extends CategoryLike & { id: number }> = T & {
  children: T[];
};

export function isOtherCategory(cat?: CategoryLike | null): boolean {
  if (!cat) return false;
  return Boolean(cat.isSystem || cat.slug?.trim().toLowerCase() === "khac");
}

function compareByDisplayOrderThenName(a: CategoryLike, b: CategoryLike): number {
  const orderA = a.displayOrder ?? Number.MAX_SAFE_INTEGER;
  const orderB = b.displayOrder ?? Number.MAX_SAFE_INTEGER;
  if (orderA !== orderB) return orderA - orderB;
  return (a.name ?? "").localeCompare(b.name ?? "", "vi");
}

/**
 * Giữ nguyên thứ tự gốc của các danh mục thường, đẩy danh mục hệ thống ("Khác") xuống cuối.
 */
export function sortCategoriesOtherLast<T extends CategoryLike>(
  categories: readonly T[]
): T[] {
  const regular: T[] = [];
  const systemOther: T[] = [];
  for (const cat of categories) {
    if (isOtherCategory(cat)) {
      systemOther.push(cat);
    } else {
      regular.push(cat);
    }
  }
  return [...regular, ...systemOther];
}

/**
 * Tách danh sách phẳng thành cây 2 cấp (Cha -> Con).
 * - Danh mục cha: parentId == null (hoặc không tìm thấy cha tương ứng).
 * - Danh mục con sắp theo displayOrder tăng dần -> tên.
 * - Danh mục hệ thống "Khác" luôn nằm cuối danh sách cha.
 */
export function buildCategoryTree<T extends CategoryLike & { id: number }>(
  categories: readonly T[]
): CategoryTreeNode<T>[] {
  const rootIds = new Set<number>();
  for (const cat of categories) {
    if (cat.parentId == null) {
      rootIds.add(cat.id);
    }
  }

  const parents: T[] = [];
  const childrenByParent = new Map<number, T[]>();

  for (const cat of categories) {
    if (cat.parentId != null && rootIds.has(cat.parentId)) {
      const list = childrenByParent.get(cat.parentId) ?? [];
      list.push(cat);
      childrenByParent.set(cat.parentId, list);
    } else {
      parents.push(cat);
    }
  }

  const sortedParents = sortCategoriesOtherLast(
    [...parents].sort(compareByDisplayOrderThenName)
  );

  return sortedParents.map((parent) => {
    const children = [...(childrenByParent.get(parent.id) ?? [])].sort(
      compareByDisplayOrderThenName
    );
    return {
      ...parent,
      children,
    };
  });
}

/**
 * Chọn tối đa `limit` danh mục hiển thị trên 1 hàng trang chủ (mặc định 6 ô):
 * - Tối đa `limit - 1` (5) danh mục cha không phải hệ thống, sắp theo activeAuctionCount giảm dần -> displayOrder tăng dần.
 * - Nối danh mục hệ thống "Khác" làm ô cuối cùng (#6).
 */
export function getHomepageCategories<T extends CategoryLike & { id: number }>(
  categories: readonly T[],
  limit = 6
): T[] {
  const roots = categories.filter((c) => c.parentId == null);
  const other = roots.find((c) => isOtherCategory(c));
  const regular = roots.filter((c) => !isOtherCategory(c));

  const ranked = [...regular].sort((a, b) => {
    const countDiff = (b.activeAuctionCount ?? 0) - (a.activeAuctionCount ?? 0);
    if (countDiff !== 0) return countDiff;
    const orderDiff = compareByDisplayOrderThenName(a, b);
    if (orderDiff !== 0) return orderDiff;
    return a.id - b.id;
  });

  if (other) {
    return [...ranked.slice(0, Math.max(0, limit - 1)), other];
  }
  return ranked.slice(0, Math.max(0, limit));
}

/**
 * Kiểm tra danh mục có phải danh mục lá (có thể gán trực tiếp cho sản phẩm) hay không:
 * - true nếu là "Khác" hoặc không có danh mục con nào trỏ parentId tới nó.
 */
export function isLeafCategory<T extends CategoryLike & { id: number }>(
  category: T | null | undefined,
  allCategories: readonly T[]
): boolean {
  if (!category) return false;
  if (isOtherCategory(category)) return true;
  return !allCategories.some((c) => c.parentId === category.id);
}

/**
 * Chuẩn hóa tên loại sản phẩm tự nhập (trim đầu/cuối, gộp khoảng trắng thừa liên tiếp).
 */
export function normalizeCustomCategoryName(value?: string | null): string {
  if (!value) return "";
  return value.trim().replace(/\s+/g, " ");
}

/**
 * Định dạng nhãn danh mục hiển thị:
 * - Nếu có customCategoryName khác rỗng (hoặc là danh mục Khác kèm customCategoryName) → "${categoryName} · ${trimmed}"
 * - Ngược lại → categoryName
 */
export function formatProductCategoryLabel(
  categoryName: string,
  customCategoryName?: string | null,
  isOther?: boolean
): string {
  const trimmed = normalizeCustomCategoryName(customCategoryName);
  if (!trimmed) {
    return categoryName;
  }
  const baseName = categoryName.trim() || (isOther ? "Khác" : "");
  return baseName ? `${baseName} · ${trimmed}` : trimmed;
}
