import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopListClient } from "@/features/shop/components";
import ShopsLoading from "./loading";

export const metadata: Metadata = {
  title: "Cửa hàng | OmniBid",
  description:
    "Khám phá các gian hàng người bán uy tín theo điểm đánh giá và số đơn hoàn tất tại OmniBid.",
};

export default function ShopsPage() {
  return (
    <Suspense fallback={<ShopsLoading />}>
      <ShopListClient />
    </Suspense>
  );
}
