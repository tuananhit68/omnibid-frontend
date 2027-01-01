import { z } from "zod";

export const ALLOWED_BANNER_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_BANNER_SIZE_BYTES = 5 * 1024 * 1024;

export const SHOP_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validateShopBannerFile(file: File): string | null {
  if (!(ALLOWED_BANNER_TYPES as readonly string[]).includes(file.type)) {
    return "Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WEBP.";
  }
  if (file.size > MAX_BANNER_SIZE_BYTES) {
    return "Dung lượng ảnh bìa tối đa 5 MB.";
  }
  return null;
}

export const updateShopSchema = z.object({
  shopName: z
    .string()
    .trim()
    .min(2, "Tên gian hàng phải từ 2 đến 100 ký tự.")
    .max(100, "Tên gian hàng phải từ 2 đến 100 ký tự."),
  slug: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || (val.length >= 3 && val.length <= 120),
      "Đường dẫn (slug) phải từ 3 đến 120 ký tự."
    )
    .refine(
      (val) => val === "" || SHOP_SLUG_REGEX.test(val),
      "Đường dẫn chỉ gồm chữ thường không dấu, số và dấu gạch ngang."
    ),
  description: z
    .string()
    .max(1000, "Mô tả gian hàng tối đa 1000 ký tự."),
});

export type UpdateShopFormValues = z.infer<typeof updateShopSchema>;
