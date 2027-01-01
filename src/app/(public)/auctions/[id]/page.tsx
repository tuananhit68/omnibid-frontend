import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  AuctionDetailClient,
  fetchAuctionBidsServer,
  fetchAuctionDetailServer,
} from "@/features/auction";
import { formatDateTime, formatMoney } from "@/lib/format";

interface AuctionDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: AuctionDetailPageProps): Promise<Metadata> {
  try {
    const { id } = await params;
    const auctionId = Number(id);
    if (!Number.isInteger(auctionId) || auctionId <= 0) {
      return { title: "Không tìm thấy phiên đấu giá | OmniBid" };
    }

    const result = await fetchAuctionDetailServer(auctionId);
    if (!result.data) {
      return { title: `Phiên đấu giá #${auctionId} | OmniBid` };
    }

    const auction = result.data;
    const title = `${auction.title} | OmniBid`;
    const pricePart = `Giá hiện tại: ${formatMoney(auction.currentPrice)}`;
    const endPart = `Kết thúc: ${formatDateTime(auction.endTime)}`;
    const snippet = auction.description.trim().slice(0, 110);
    const description = snippet
      ? `${pricePart} · ${endPart}. ${snippet}`
      : `${pricePart} · ${endPart} trên sàn đấu giá OmniBid.`;
    const images = auction.primaryImageUrl
      ? [{ url: auction.primaryImageUrl, alt: auction.title }]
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
        images: auction.primaryImageUrl ? [auction.primaryImageUrl] : undefined,
      },
    };
  } catch {
    return { title: "Phiên đấu giá | OmniBid" };
  }
}

export default async function AuctionDetailPage({
  params,
}: AuctionDetailPageProps) {
  const { id } = await params;
  const auctionId = Number(id);
  if (!Number.isInteger(auctionId) || auctionId <= 0) {
    notFound();
  }

  const [detailRes, bidsRes] = await Promise.all([
    fetchAuctionDetailServer(auctionId),
    fetchAuctionBidsServer(auctionId, 20),
  ]);

  if (detailRes.notFound) {
    notFound();
  }

  return (
    <AuctionDetailClient
      auctionId={auctionId}
      initialAuction={detailRes.data}
      initialBids={bidsRes}
    />
  );
}
