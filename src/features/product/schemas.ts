import { z } from "zod";
import {
  isLeafCategory,
  isOtherCategory,
  normalizeCustomCategoryName,
  type CategoryLike,
} from "@/lib/category";
import { ProductCondition } from "@/types/enums";

export interface CategoryOptionLike extends CategoryLike {
  id: number;
}

const baseProductFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Tiêu đề phải có ít nhất 3 ký tự.")
    .max(200, "Tiêu đề tối đa 200 ký tự."),
  categoryId: z
    .number({ message: "Vui lòng chọn danh mục." })
    .int("Danh mục không hợp lệ.")
    .positive("Vui lòng chọn danh mục."),
  customCategoryName: z.string().optional(),
  condition: z.enum(
    [
      ProductCondition.NEW,
      ProductCondition.LIKE_NEW,
      ProductCondition.GOOD,
      ProductCondition.FAIR,
      ProductCondition.POOR,
    ],
    { message: "Vui lòng chọn tình trạng sản phẩm." }
  ),
  description: z
    .string()
    .trim()
    .min(10, "Mô tả sản phẩm cần ít nhất 10 ký tự.")
    .max(5000, "Mô tả sản phẩm tối đa 5000 ký tự."),
});

export function createProductFormSchema(
  categories: readonly CategoryOptionLike[]
) {
  return baseProductFormSchema.superRefine((data, ctx) => {
    const selected = categories.find((c) => c.id === data.categoryId);
    if (selected && !isLeafCategory(selected, categories)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["categoryId"],
        message: "Vui lòng chọn danh mục cụ thể thay vì nhóm danh mục cha.",
      });
      return;
    }
    if (!isOtherCategory(selected)) {
      return;
    }
    const normalized = normalizeCustomCategoryName(data.customCategoryName);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customCategoryName"],
        message: "Vui lòng nhập tên loại sản phẩm cụ thể khi chọn danh mục Khác",
      });
      return;
    }
    if (normalized.length < 2 || normalized.length > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customCategoryName"],
        message: "Tên loại sản phẩm cụ thể phải từ 2 đến 100 ký tự",
      });
    }
  });
}

export const productFormSchema = createProductFormSchema([]);

export type ProductFormValues = z.infer<typeof baseProductFormSchema>;
