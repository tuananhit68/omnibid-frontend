import Link from "next/link";
import { Store } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { getButtonClassName } from "@/components/ui/Button";

export default function ShopNotFound() {
  return (
    <Card className="mx-auto max-w-lg p-8 text-center space-y-4">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-surface-subtle text-text-tertiary">
        <Store className="size-6" aria-hidden="true" />
      </div>
      <div className="space-y-1.5">
        <h1 className="text-h2 text-text">Không tìm thấy cửa hàng</h1>
        <p className="text-body text-text-secondary">
          Cửa hàng này không tồn tại hoặc hiện đã tạm ngừng hoạt động.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <Link
          href="/shops"
          className={getButtonClassName({ variant: "primary", size: "md" })}
        >
          Xem danh sách cửa hàng
        </Link>
        <Link
          href="/auctions"
          className={getButtonClassName({ variant: "secondary", size: "md" })}
        >
          Khám phá phiên đấu giá
        </Link>
      </div>
    </Card>
  );
}
