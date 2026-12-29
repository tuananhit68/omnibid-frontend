/**
 * Khử trùng lặp toast OUTBID khi người dùng vừa bị Auto-Bid vượt ngay lúc đặt tay
 * và đồng thời nhận thêm WS notification OUTBID trong vài giây sau đó.
 */
const AUTO_OUTBID_DEDUP_MS = 5_000;
const recentAutoOutbidByAuction = new Map<number, number>();

export function markAutoOutbidNotice(auctionId: number): void {
  recentAutoOutbidByAuction.set(auctionId, Date.now());
}

export function shouldSuppressOutbidToast(auctionId?: number | null): boolean {
  if (!auctionId) return false;
  const ts = recentAutoOutbidByAuction.get(auctionId);
  if (!ts) return false;
  if (Date.now() - ts <= AUTO_OUTBID_DEDUP_MS) {
    recentAutoOutbidByAuction.delete(auctionId);
    return true;
  }
  recentAutoOutbidByAuction.delete(auctionId);
  return false;
}
