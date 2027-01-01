import type { Metadata } from "next";
import { MyShopClient } from "@/features/shop/components";

export const metadata: Metadata = {
  title: "Cửa hàng của tôi | OmniBid",
  description:
    "Quản lý thông tin gian hàng, ảnh bìa và chỉ số uy tín người bán trên OmniBid.",
};

export default function MyShopPage() {
  return <MyShopClient />;
}
