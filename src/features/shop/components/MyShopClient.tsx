"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Gavel,
  Star,
  Store,
  TrendingUp,
} from "lucide-react";
import { Button, getButtonClassName } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/types";
import { getErrorMessage } from "@/lib/errors";
import { useMyShop, useUpdateMyShop } from "../me-hooks";
import { updateShopSchema, type UpdateShopFormValues } from "../schemas";
import { MyShopBannerUploader } from "./MyShopBannerUploader";
import { SellerTierBadge } from "./SellerTierBadge";

export function MyShopClient() {
  const toast = useToast();
  const { data: shop, isLoading, isError, error, refetch } = useMyShop();
  const updateMutation = useUpdateMyShop();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors, isDirty },
  } = useForm<UpdateShopFormValues>({
    resolver: zodResolver(updateShopSchema),
    defaultValues: {
      shopName: "",
      slug: "",
      description: "",
    },
  });

  useEffect(() => {
    if (!shop) return;
    reset({
      shopName: shop.shopName,
      slug: shop.slug,
      description: shop.description ?? "",
    });
  }, [shop, reset]);

  const watchedSlug = useWatch({ control, name: "slug" });
  const watchedDesc = useWatch({ control, name: "description" }) ?? "";

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-60 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  if (isError || !shop) {
    return (
      <ErrorState
        title="Không thể tải thông tin cửa hàng của bạn"
        message={
          error instanceof ApiError
            ? getErrorMessage(error.code, error.message)
            : getErrorMessage("INTERNAL_ERROR")
        }
        onRetry={() => void refetch()}
      />
    );
  }

  const publicShopHref = `/shops/${encodeURIComponent(shop.slug || String(shop.id))}`;

  const onSubmit = (values: UpdateShopFormValues) => {
    setServerError(null);
    updateMutation.mutate(
      {
        shopName: values.shopName.trim(),
        slug: values.slug.trim() || undefined,
        description: values.description.trim() || null,
      },
      {
        onSuccess: (updated) => {
          reset({
            shopName: updated.shopName,
            slug: updated.slug,
            description: updated.description ?? "",
          });
          toast.success("Đã lưu thay đổi thông tin cửa hàng.");
        },
        onError: (err) => {
          if (err instanceof ApiError) {
            if (err.code === "SHOP_SLUG_ALREADY_EXISTS") {
              setError("slug", {
                type: "server",
                message: getErrorMessage("SHOP_SLUG_ALREADY_EXISTS"),
              });
              setFocus("slug");
              return;
            }
            if (err.code === "VALIDATION_ERROR" && err.fieldErrors) {
              let firstFocused = false;
              for (const [field, msg] of Object.entries(err.fieldErrors)) {
                if (
                  field === "shopName" ||
                  field === "slug" ||
                  field === "description"
                ) {
                  setError(field, { type: "server", message: msg });
                  if (!firstFocused) {
                    setFocus(field);
                    firstFocused = true;
                  }
                }
              }
              if (!firstFocused) setServerError(err.message);
              return;
            }
            setServerError(getErrorMessage(err.code, err.message));
            return;
          }
          setServerError(getErrorMessage("INTERNAL_ERROR"));
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-h1 text-text">Cửa hàng của tôi</h1>
            <SellerTierBadge tier={shop.sellerTier} />
          </div>
          <p className="text-small text-text-secondary">
            Quản lý tên gian hàng, đường dẫn công khai, mô tả và ảnh bìa hiển thị với người mua.
          </p>
        </div>

        <Link
          href={publicShopHref}
          className={getButtonClassName({
            variant: "secondary",
            size: "md",
            className: "shrink-0",
          })}
        >
          <span>Xem trang công khai</span>
          <ExternalLink className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Chỉ số uy tín */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4 space-y-1">
          <span className="label block">Đánh giá</span>
          <p className="inline-flex items-center gap-1.5 text-h3 font-bold text-text tabular">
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
        </Card>

        <Card className="p-4 space-y-1">
          <span className="label block">Điểm trọng số</span>
          <p className="inline-flex items-center gap-1.5 text-h3 font-bold text-primary-700 tabular">
            <TrendingUp className="size-4 shrink-0" aria-hidden="true" />
            <span>{shop.weightedScore.toFixed(2)}</span>
          </p>
        </Card>

        <Card className="p-4 space-y-1">
          <span className="label block">Đơn hoàn tất</span>
          <p className="inline-flex items-center gap-1.5 text-h3 font-bold text-text tabular">
            <CheckCircle2
              className="size-4 text-success-strong shrink-0"
              aria-hidden="true"
            />
            <span>{shop.completedOrdersCount}</span>
          </p>
        </Card>

        <Card className="p-4 space-y-1">
          <span className="label block">Phiên đang mở</span>
          <p className="inline-flex items-center gap-1.5 text-h3 font-bold text-text tabular">
            <Gavel className="size-4 text-primary-600 shrink-0" aria-hidden="true" />
            <span>{shop.activeAuctionCount}</span>
          </p>
        </Card>
      </div>

      {/* Ảnh bìa */}
      <MyShopBannerUploader
        bannerUrl={shop.bannerUrl}
        shopName={shop.shopName}
      />

      {/* Form thông tin gian hàng */}
      <Card className="p-5 md:p-6 space-y-5">
        <div className="space-y-1 border-b border-border-subtle pb-4">
          <h2 className="text-h3 text-text">Thông tin gian hàng</h2>
          <p className="text-small text-text-secondary">
            Tên cửa hàng và đường dẫn giúp người mua dễ nhận diện và tìm thấy các phiên đấu giá của bạn.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-bg p-3 text-small text-danger-strong"
          >
            <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Input
            label="Tên cửa hàng"
            required
            placeholder="Ví dụ: Minh Quân Collectors"
            leftIcon={<Store className="size-4" aria-hidden="true" />}
            error={errors.shopName?.message}
            {...register("shopName")}
          />

          <Input
            label="Đường dẫn cửa hàng (slug)"
            placeholder="vi-du-cua-hang"
            hint={`Trang công khai: /shops/${(watchedSlug || shop.slug).trim()}`}
            error={errors.slug?.message}
            {...register("slug")}
          />

          <div className="space-y-1">
            <Textarea
              label="Mô tả cửa hàng"
              rows={4}
              maxLength={1000}
              placeholder="Giới thiệu mặt hàng kinh doanh, cam kết đóng gói và thời gian giao hàng…"
              error={errors.description?.message}
              {...register("description")}
            />
            <p className="text-right text-caption text-text-tertiary tabular">
              {watchedDesc.length}/1000 ký tự
            </p>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={updateMutation.isPending}
              disabled={!isDirty}
            >
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
