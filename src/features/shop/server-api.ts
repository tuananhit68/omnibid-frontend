import type { ApiResponse } from "@/lib/api/types";
import type { ShopDetail } from "@/lib/api/contract";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";
const IS_MOCK_MODE = process.env.NEXT_PUBLIC_API_MODE === "mock";

export interface ShopServerFetchResult {
  data: ShopDetail | null;
  notFound: boolean;
  error: boolean;
}

export async function fetchPublicShopServer(
  slugOrId: string
): Promise<ShopServerFetchResult> {
  if (IS_MOCK_MODE) {
    return { data: null, notFound: false, error: false };
  }

  try {
    const res = await fetch(
      `${API_BASE}/shops/${encodeURIComponent(slugOrId)}`,
      {
        cache: "no-store",
        headers: { Accept: "application/json" },
      }
    );

    if (res.status === 404) {
      return { data: null, notFound: true, error: false };
    }
    if (!res.ok) {
      return { data: null, notFound: false, error: true };
    }

    const json = (await res.json()) as ApiResponse<ShopDetail>;
    if (!json.success) {
      if (json.error.code === "NOT_FOUND") {
        return { data: null, notFound: true, error: false };
      }
      return { data: null, notFound: false, error: true };
    }

    return { data: json.data, notFound: false, error: false };
  } catch {
    return { data: null, notFound: false, error: true };
  }
}
