import type { ShopBannerResponse, ShopDetail } from "@/lib/api/contract";
import { UserRole } from "@/types/enums";
import { SHOP_SLUG_REGEX } from "@/features/shop/schemas";
import { requireMockAuth } from "../auth";
import { mockError } from "../errors";
import { makeNeutralSvgDataUrl } from "../seed";
import { handleGetPublicShop, handleGetPublicShops } from "./shops";

interface ShopOverride {
  shopName?: string;
  slug?: string;
  description?: string | null;
  bannerUrl?: string | null;
}

const MY_SHOP_OVERRIDES = new Map<number, ShopOverride>();

function readFileAsDataUrl(file: File): Promise<string> {
  if (typeof FileReader === "undefined") {
    return Promise.resolve(
      makeNeutralSvgDataUrl("Ảnh bìa cửa hàng", file.name, "#0037b0", "#e9edff")
    );
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(
        typeof reader.result === "string"
          ? reader.result
          : makeNeutralSvgDataUrl("Ảnh bìa cửa hàng", file.name)
      );
    reader.onerror = () =>
      resolve(makeNeutralSvgDataUrl("Ảnh bìa cửa hàng", file.name));
    reader.readAsDataURL(file);
  });
}

export function handleGetMyShop(authHeader: string | undefined): ShopDetail {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const base = handleGetPublicShop(String(user.id));
  const override = MY_SHOP_OVERRIDES.get(user.id);
  if (!override) return base;
  return {
    ...base,
    ...override,
  };
}

export function handleUpdateMyShop(
  authHeader: string | undefined,
  body: Record<string, unknown>
): ShopDetail {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const base = handleGetMyShop(authHeader);

  const shopName =
    typeof body.shopName === "string" ? body.shopName.trim() : "";
  if (shopName.length < 2 || shopName.length > 100) {
    throw mockError("VALIDATION_ERROR", "Tên gian hàng phải từ 2 đến 100 ký tự", {
      fields: { shopName: "Tên gian hàng phải từ 2 đến 100 ký tự" },
    });
  }

  let slug = base.slug;
  if (typeof body.slug === "string" && body.slug.trim().length > 0) {
    const nextSlug = body.slug.trim();
    if (
      nextSlug.length < 3 ||
      nextSlug.length > 120 ||
      !SHOP_SLUG_REGEX.test(nextSlug)
    ) {
      throw mockError("VALIDATION_ERROR", "Slug cửa hàng không hợp lệ", {
        fields: {
          slug: "Slug phải từ 3–120 ký tự gồm chữ thường, số và dấu gạch ngang",
        },
      });
    }

    const allShops = handleGetPublicShops(new URLSearchParams("size=100")).content;
    const conflict = allShops.some((s) => {
      if (s.ownerId === user.id) return false;
      const effectiveSlug = MY_SHOP_OVERRIDES.get(s.ownerId)?.slug ?? s.slug;
      return effectiveSlug.toLowerCase() === nextSlug.toLowerCase();
    });
    if (conflict) {
      throw mockError("SHOP_SLUG_ALREADY_EXISTS");
    }
    slug = nextSlug;
  }

  const description =
    typeof body.description === "string"
      ? body.description.trim() || null
      : null;
  if (description && description.length > 1000) {
    throw mockError("VALIDATION_ERROR", "Mô tả tối đa 1000 ký tự", {
      fields: { description: "Mô tả gian hàng tối đa 1000 ký tự" },
    });
  }

  const prev = MY_SHOP_OVERRIDES.get(user.id) ?? {};
  MY_SHOP_OVERRIDES.set(user.id, {
    ...prev,
    shopName,
    slug,
    description,
  });

  return handleGetMyShop(authHeader);
}

export async function handleUploadMyShopBanner(
  authHeader: string | undefined,
  formData: FormData
): Promise<ShopBannerResponse> {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  const file = formData.get("file");
  if (!(file instanceof File)) {
    throw mockError("INVALID_IMAGE", "Vui lòng chọn tệp ảnh bìa hợp lệ.");
  }

  const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
  if (!allowed.has(file.type) || file.size > 5 * 1024 * 1024) {
    throw mockError("INVALID_IMAGE");
  }

  const bannerUrl = await readFileAsDataUrl(file);
  const prev = MY_SHOP_OVERRIDES.get(user.id) ?? {};
  MY_SHOP_OVERRIDES.set(user.id, { ...prev, bannerUrl });

  return { bannerUrl };
}
