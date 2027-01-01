import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ShopDetailClient,
  fetchPublicShopServer,
} from "@/features/shop";

interface ShopDetailPageProps {
  params: Promise<{ slugOrId: string }>;
}

export async function generateMetadata({
  params,
}: ShopDetailPageProps): Promise<Metadata> {
  try {
    const { slugOrId } = await params;
    if (!slugOrId || !slugOrId.trim()) {
      return { title: "Không tìm thấy cửa hàng | OmniBid" };
    }

    const result = await fetchPublicShopServer(slugOrId);
    if (!result.data) {
      return { title: "Cửa hàng | OmniBid" };
    }

    const shop = result.data;
    const ratingText =
      shop.ratingCount > 0
        ? `Đánh giá ${shop.ratingAvg.toFixed(1)}/5 (${shop.ratingCount} lượt) · ${shop.completedOrdersCount} đơn hoàn tất.`
        : `${shop.completedOrdersCount} đơn hoàn tất trên OmniBid.`;
    const description = shop.description
      ? `${shop.description.slice(0, 120)} — ${ratingText}`
      : `Gian hàng ${shop.shopName} trên OmniBid. ${ratingText}`;
    const title = `${shop.shopName} | OmniBid`;
    const images = shop.bannerUrl
      ? [{ url: shop.bannerUrl, alt: shop.shopName }]
      : undefined;

    return {
      title,
      description,
      openGraph: {
        type: "website",
        title,
        description,
        images,
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: shop.bannerUrl ? [shop.bannerUrl] : undefined,
      },
    };
  } catch {
    return { title: "Cửa hàng | OmniBid" };
  }
}

export default async function ShopDetailPage({
  params,
}: ShopDetailPageProps) {
  const { slugOrId } = await params;
  if (!slugOrId || !slugOrId.trim()) {
    notFound();
  }

  const shopRes = await fetchPublicShopServer(slugOrId);
  if (shopRes.notFound) {
    notFound();
  }

  return (
    <ShopDetailClient
      slugOrId={slugOrId}
      initialShop={shopRes.data}
    />
  );
}
