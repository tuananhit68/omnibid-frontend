import { isOtherCategory, type CategoryLike } from "./category";

export interface CategoryTreeItem extends CategoryLike {
  id: number;
  name: string;
}

export interface RecursiveCategoryNode<T extends CategoryTreeItem> {
  item: T;
  children: RecursiveCategoryNode<T>[];
}

export interface FilteredCategoryTreeResult<T extends CategoryTreeItem> {
  nodes: RecursiveCategoryNode<T>[];
  autoExpandedIds: Set<number>;
}

/**
 * Chuẩn hóa chuỗi tiếng Việt: chuyển thường, bỏ dấu (kể cả đ/Đ), gộp khoảng trắng.
 * Ví dụ: "Điện thoại & Phụ kiện" -> "dien thoai & phu kien"
 */
export function normalizeViText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

function compareNodes<T extends CategoryTreeItem>(a: T, b: T): number {
  const aOther = isOtherCategory(a);
  const bOther = isOtherCategory(b);
  if (aOther !== bOther) return aOther ? 1 : -1;

  const orderA = a.displayOrder ?? Number.MAX_SAFE_INTEGER;
  const orderB = b.displayOrder ?? Number.MAX_SAFE_INTEGER;
  if (orderA !== orderB) return orderA - orderB;

  return a.name.localeCompare(b.name, "vi");
}

/**
 * Xây dựng cây danh mục đa cấp (2+ cấp) từ danh sách phẳng.
 * - Các node không có `parentId` hoặc `parentId` không tồn tại (hoặc tự trỏ vòng) được đặt ở gốc.
 * - Danh mục hệ thống "Khác" luôn nằm cuối ở cấp gốc.
 */
export function buildCategoryTree<T extends CategoryTreeItem>(
  categories: readonly T[]
): RecursiveCategoryNode<T>[] {
  const byId = new Map<number, T>();
  for (const cat of categories) {
    byId.set(cat.id, cat);
  }

  const childrenMap = new Map<number, T[]>();
  const roots: T[] = [];

  for (const cat of categories) {
    const pid = cat.parentId;
    if (pid != null && pid !== cat.id && byId.has(pid)) {
      const list = childrenMap.get(pid) ?? [];
      list.push(cat);
      childrenMap.set(pid, list);
    } else {
      roots.push(cat);
    }
  }

  const buildBranch = (
    item: T,
    visited: Set<number>
  ): RecursiveCategoryNode<T> => {
    const nextVisited = new Set(visited);
    nextVisited.add(item.id);
    const rawChildren = [...(childrenMap.get(item.id) ?? [])]
      .filter((child) => !nextVisited.has(child.id))
      .sort(compareNodes);
    return {
      item,
      children: rawChildren.map((child) => buildBranch(child, nextVisited)),
    };
  };

  return [...roots]
    .sort(compareNodes)
    .map((root) => buildBranch(root, new Set()));
}

/**
 * Lọc cây danh mục theo từ khóa không dấu tiếng Việt:
 * - Nếu node cha khớp → giữ nguyên node cha và toàn bộ cây con của nó.
 * - Nếu chỉ node con khớp → giữ node cha, các con khớp, và tự thêm ID cha vào `autoExpandedIds`.
 */
export function filterCategoryTree<T extends CategoryTreeItem>(
  nodes: readonly RecursiveCategoryNode<T>[],
  keyword: string
): FilteredCategoryTreeResult<T> {
  const query = normalizeViText(keyword);
  const autoExpandedIds = new Set<number>();

  if (!query) {
    return { nodes: [...nodes], autoExpandedIds };
  }

  const visit = (
    node: RecursiveCategoryNode<T>
  ): RecursiveCategoryNode<T> | null => {
    const selfMatched = normalizeViText(node.item.name).includes(query);
    if (selfMatched) {
      if (node.children.length > 0) {
        autoExpandedIds.add(node.item.id);
      }
      return node;
    }

    const matchedChildren: RecursiveCategoryNode<T>[] = [];
    for (const child of node.children) {
      const filteredChild = visit(child);
      if (filteredChild) {
        matchedChildren.push(filteredChild);
      }
    }

    if (matchedChildren.length > 0) {
      autoExpandedIds.add(node.item.id);
      return {
        item: node.item,
        children: matchedChildren,
      };
    }

    return null;
  };

  const result: RecursiveCategoryNode<T>[] = [];
  for (const root of nodes) {
    const filtered = visit(root);
    if (filtered) result.push(filtered);
  }

  return { nodes: result, autoExpandedIds };
}

/**
 * Tìm danh sách ID tổ tiên của `targetId` để tự động bung nhánh khi mở popover.
 */
export function findCategoryAncestorIds<T extends CategoryTreeItem>(
  categories: readonly T[],
  targetId: number | null | undefined
): Set<number> {
  const ancestors = new Set<number>();
  if (!targetId) return ancestors;

  const byId = new Map<number, T>();
  for (const c of categories) byId.set(c.id, c);

  let current = byId.get(targetId);
  const guard = new Set<number>();
  while (current?.parentId != null && !guard.has(current.parentId)) {
    guard.add(current.parentId);
    ancestors.add(current.parentId);
    current = byId.get(current.parentId);
  }
  return ancestors;
}
