import type { Metadata } from "next";
import { Suspense } from "react";
import { MyWatchlistClient } from "@/features/watchlist";
import MyWatchlistLoading from "./loading";

export const metadata: Metadata = {
  title: "Phiên đang theo dõi | OmniBid",
  description: "Danh sách các phiên đấu giá bạn đang theo dõi trên OmniBid.",
};

export default function MyWatchlistPage() {
  return (
    <Suspense fallback={<MyWatchlistLoading />}>
      <MyWatchlistClient />
    </Suspense>
  );
}
