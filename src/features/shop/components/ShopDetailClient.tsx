"use client";

import { useState } from "react";
import { notFound, useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  Flag,
  Gavel,
  Star,
  Store,
  TrendingUp,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { SafeImage } from "@/components/ui/SafeImage";
import { SegmentedControl, type SegmentedOption } from "@/components/ui/SegmentedControl";
import { Skeleton } from "@/components/ui/Skeleton";
import { TabList, Tabs, TabTrigger } from "@/components/ui/Tabs";
import { AuctionCard } from "@/features/auction/components/AuctionCard";
import { ReportModal } from "@/features/report/components";
import { isApiError } from "@/lib/api/types";
import { useSession } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { AuctionStatus } from "@/types/enums";
import { usePublicShop, useShopAuctions } from "../hooks";
import type { ShopDetail } from "../types";
import { SellerTierBadge } from "./SellerTierBadge";
import { ShopReviewsSection } from "./ShopReviewsSection";

type ShopTab = "auctions" | "reviews";
type AuctionTabStatus =
  | typeof AuctionStatus.ACTIVE
  | typeof AuctionStatus.SCHEDULED
  | typeof AuctionStatus.ENDED;

const AUCTION_STATUS_OPTIONS: SegmentedOption<AuctionTabStatus>[] = [
  { value: AuctionStatus.ACTIVE, label: "Đang mở" },
  { value: AuctionStatus.SCHEDULED, label: "Sắp mở" },
  { value: AuctionStatus.ENDED, label: "Đã kết thúc" },
];

const AUCTIONS_PAGE_SIZE = 12;

export interface ShopDetailClientProps {
  slugOrId: string;
  initialShop?: ShopDetail | null;
}

export function ShopDetailClient({
  slugOrId,
  initialShop,
}: ShopDetailClientProps) {
  const router = useRouter();
  const { user, isAuthenticated, isAdmin } = useSession();
  const [activeTab, setActiveTab] = useState<ShopTab>("auctions");
  const [auctionStatus, setAuctionStatus] = useState<AuctionTabStatus>(
    AuctionStatus.ACTIVE
  );
  const [auctionPage, setAuctionPage] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);

  const shopQuery = usePublicShop(slugOrId, initialShop);
  const auctionsQuery = useShopAuctions(
    slugOrId,
    {
      status: auctionStatus,
      page: auctionPage,
      size: AUCTIONS_PAGE_SIZE,
      sort:
        auctionStatus === AuctionStatus.ENDED
          ? "endTime,desc"
          : "endTime,asc",
    },
    activeTab === "auctions" && Boolean(shopQuery.data)
  );

  if (shopQuery.isLoading && !shopQuery.data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-12 w-72 rounded-lg" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-96 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (
    shopQuery.isError &&
    isApiError(shopQuery.error) &&
    (shopQuery.error.code === "NOT_FOUND" || shopQuery.error.status === 404)
  ) {
    notFound();
  }

  if (shopQuery.isError || !shopQuery.data) {
    return (
      <ErrorState
        title="Không thể tải thông tin cửa hàng"
        message={
          isApiError(shopQuery.error) ? shopQuery.error.message : undefined
        }
        onRetry={() => void shopQuery.refetch()}
      />
    );
  }

  const shop = shopQuery.data;
  const auctions = auctionsQuery.data?.content ?? [];
  const canReportShop = !isAdmin && user?.id !== shop.ownerId;

  const handleOpenReportShop = () => {
    if (!isAuthenticated) {
      router.push(`/login?next=${encodeURIComponent(`/shops/${shop.slug}`)}`);
      return;
    }
    setReportOpen(true);
  };

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: "Trang chủ", href: "/" },
          { label: "Cửa hàng", href: "/shops" },
          { label: shop.shopName },
        ]}
      />

      {/* Header cửa hàng */}
      <Card className="overflow-hidden p-0 md:p-0">
        <div className="relative h-36 sm:h-48 w-full bg-surface-subtle border-b border-border-subtle">
          {shop.bannerUrl ? (
            <SafeImage
              src={shop.bannerUrl}
              alt={`Ảnh bìa ${shop.shopName}`}
              fill
              priority
              sizes="(max-width: 1216px) 100vw, 1216px"
              className="size-full object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center bg-primary-50/70 text-primary-600/35">
              <Store className="size-14" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="p-5 md:p-6 space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4 min-w-0">
              <Avatar
                src={shop.ownerAvatarUrl}
                name={shop.shopName}
                size="xl"
                className="shrink-0"
              />
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-h1 text-text break-words">
                    {shop.shopName}
                  </h1>
                  <SellerTierBadge tier={shop.sellerTier} />
                </div>
                <p className="text-small text-text-secondary">
                  Chủ cửa hàng: <strong className="text-text">{shop.ownerName}</strong>
                </p>
                <p className="inline-flex items-center gap-1.5 text-caption text-text-tertiary tabular">
                  <Calendar className="size-3.5" aria-hidden="true" />
                  <span>Tham gia từ {formatDate(shop.createdAt)}</span>
                </p>
              </div>
            </div>

            {canReportShop && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<Flag className="size-3.5" aria-hidden="true" />}
                onClick={handleOpenReportShop}
                className="shrink-0 self-start text-text-secondary hover:text-danger"
              >
                Báo cáo cửa hàng
              </Button>
            )}
          </div>

          {shop.description && (
            <p className="text-body text-text-secondary whitespace-pre-line">
              {shop.description}
            </p>
          )}

          {/* Chỉ số uy tín */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg bg-surface-subtle p-3.5">
              <span className="label block">Điểm đánh giá</span>
              <p className="mt-1 inline-flex items-center gap-1.5 text-h3 font-bold text-text tabular">
                <Star
                  className="size-4 text-warning fill-warning shrink-0"
                  aria-hidden="true"
                />
                {shop.ratingCount > 0 ? (
                  <>
                    <span>{shop.ratingAvg.toFixed(1)}</span>
                    <span className="text-caption font-normal text-text-tertiary">
                      ({shop.ratingCount})
                    </span>
                  </>
                ) : (
                  <span className="text-small font-medium text-text-tertiary">
                    Chưa có
                  </span>
                )}
              </p>
            </div>

            <div className="rounded-lg bg-surface-subtle p-3.5">
              <span className="label block">Điểm trọng số</span>
              <p className="mt-1 inline-flex items-center gap-1.5 text-h3 font-bold text-primary-700 tabular">
                <TrendingUp className="size-4 shrink-0" aria-hidden="true" />
                <span>{shop.weightedScore.toFixed(2)}</span>
              </p>
            </div>

            <div className="rounded-lg bg-surface-subtle p-3.5">
              <span className="label block">Đơn hoàn tất</span>
              <p className="mt-1 inline-flex items-center gap-1.5 text-h3 font-bold text-text tabular">
                <CheckCircle2
                  className="size-4 text-success-strong shrink-0"
                  aria-hidden="true"
                />
                <span>{shop.completedOrdersCount}</span>
              </p>
            </div>

            <div className="rounded-lg bg-surface-subtle p-3.5">
              <span className="label block">Phiên đang mở</span>
              <p className="mt-1 inline-flex items-center gap-1.5 text-h3 font-bold text-text tabular">
                <Gavel
                  className="size-4 text-primary-600 shrink-0"
                  aria-hidden="true"
                />
                <span>{shop.activeAuctionCount}</span>
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Tabs Phiên đấu giá & Đánh giá */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as ShopTab)}
      >
        <TabList aria-label="Nội dung cửa hàng">
          <TabTrigger value="auctions">Phiên đấu giá</TabTrigger>
          <TabTrigger
            value="reviews"
            badge={shop.ratingCount > 0 ? shop.ratingCount : undefined}
          >
            Đánh giá
          </TabTrigger>
        </TabList>
      </Tabs>

      {activeTab === "auctions" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedControl
              ariaLabel="Lọc trạng thái phiên của cửa hàng"
              options={AUCTION_STATUS_OPTIONS}
              value={auctionStatus}
              onChange={(next) => {
                setAuctionStatus(next);
                setAuctionPage(0);
              }}
            />
            {auctionsQuery.data && (
              <span className="text-small text-text-secondary tabular">
                {auctionsQuery.data.totalElements} phiên
              </span>
            )}
          </div>

          {auctionsQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-96 rounded-xl" />
              ))}
            </div>
          ) : auctionsQuery.isError ? (
            <ErrorState
              title="Không thể tải phiên đấu giá của cửa hàng"
              message={
                isApiError(auctionsQuery.error)
                  ? auctionsQuery.error.message
                  : undefined
              }
              onRetry={() => void auctionsQuery.refetch()}
            />
          ) : auctions.length === 0 ? (
            <Card className="p-6">
              <EmptyState
                icon={<Gavel className="size-7" aria-hidden="true" />}
                title="Không có phiên đấu giá nào ở trạng thái này"
                description="Thử chuyển sang trạng thái khác để xem các phiên của cửa hàng."
              />
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {auctions.map((auction) => (
                  <AuctionCard key={auction.id} auction={auction} />
                ))}
              </div>
              {auctionsQuery.data && auctionsQuery.data.totalPages > 1 && (
                <Pagination
                  page={auctionPage}
                  totalPages={auctionsQuery.data.totalPages}
                  totalElements={auctionsQuery.data.totalElements}
                  pageSize={AUCTIONS_PAGE_SIZE}
                  onPageChange={setAuctionPage}
                />
              )}
            </>
          )}
        </div>
      ) : (
        <ShopReviewsSection slugOrId={slugOrId} />
      )}

      {canReportShop && (
        <ReportModal
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          shopTarget={{
            id: shop.id,
            shopName: shop.shopName,
            slug: shop.slug,
          }}
        />
      )}
    </div>
  );
}
