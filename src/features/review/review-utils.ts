import type { ReviewItem } from "@/lib/api/contract";

export const REVIEW_EDIT_WINDOW_DAYS = 7;
export const REVIEW_EDIT_WINDOW_MS = REVIEW_EDIT_WINDOW_DAYS * 24 * 60 * 60 * 1000;

/**
 * Kiểm tra đánh giá có còn được phép chỉnh sửa hay không:
 * - Chưa từng chỉnh sửa (editedAt === null)
 * - Không bị ẩn (isHidden === false)
 * - Còn trong cửa sổ 7 ngày kể từ thời điểm tạo
 */
export function canEditReview(
  review: ReviewItem | null | undefined,
  nowMs = Date.now()
): boolean {
  if (!review) return false;
  if (review.editedAt !== null) return false;
  if (review.isHidden) return false;

  const createdMs = Date.parse(review.createdAt);
  if (Number.isNaN(createdMs)) return false;

  return nowMs - createdMs <= REVIEW_EDIT_WINDOW_MS;
}

export function getRatingLabel(rating: number): string {
  switch (rating) {
    case 5:
      return "Rất hài lòng";
    case 4:
      return "Hài lòng";
    case 3:
      return "Bình thường";
    case 2:
      return "Chưa hài lòng";
    case 1:
      return "Rất không hài lòng";
    default:
      return "Chọn số sao";
  }
}
