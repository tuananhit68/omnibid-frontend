import { describe, expect, it } from "vitest";
import type { BidHistoryItem } from "@/lib/api/contract";
import { insertBidSorted } from "@/features/auction/hooks";

function createBid(id: number, amount: number): BidHistoryItem {
  return {
    id,
    amount,
    bidderName: `Người đặt ${id}`,
    createdAt: "2026-05-10T10:00:00+07:00",
  };
}

describe("insertBidSorted", () => {
  it("inserts a newer higher bid at the top", () => {
    const existing = [createBid(2, 2_000_000), createBid(1, 1_500_000)];
    const result = insertBidSorted(existing, createBid(3, 2_500_000));

    expect(result?.map((b) => b.id)).toEqual([3, 2, 1]);
  });

  it("keeps descending amount order when an out-of-order lower bid arrives", () => {
    const existing = [createBid(3, 2_500_000), createBid(1, 1_500_000)];
    const result = insertBidSorted(existing, createBid(2, 2_000_000));

    expect(result?.map((b) => b.id)).toEqual([3, 2, 1]);
  });

  it("tie-breaks equal amounts by id descending", () => {
    const existing = [createBid(4, 2_000_000), createBid(1, 1_500_000)];
    const result = insertBidSorted(existing, createBid(5, 2_000_000));

    expect(result?.map((b) => b.id)).toEqual([5, 4, 1]);
  });

  it("returns null when bid id already exists", () => {
    const existing = [createBid(2, 2_000_000), createBid(1, 1_500_000)];
    const result = insertBidSorted(existing, createBid(2, 2_000_000));

    expect(result).toBeNull();
  });
});
