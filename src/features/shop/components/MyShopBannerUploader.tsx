"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { AlertCircle, ImagePlus, Store } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SafeImage } from "@/components/ui/SafeImage";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/types";
import { getErrorMessage } from "@/lib/errors";
import { useUploadMyShopBanner } from "../me-hooks";
import { validateShopBannerFile } from "../schemas";

export interface MyShopBannerUploaderProps {
  bannerUrl: string | null;
  shopName: string;
}

export function MyShopBannerUploader({
  bannerUrl,
  shopName,
}: MyShopBannerUploaderProps) {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadMutation = useUploadMyShopBanner();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setBannerError(null);
    const validationErr = validateShopBannerFile(file);
    if (validationErr) {
      setBannerError(validationErr);
      return;
    }

    const nextPreview = URL.createObjectURL(file);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextPreview;
    });

    uploadMutation.mutate(file, {
      onSuccess: () => {
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        toast.success("Đã cập nhật ảnh bìa cửa hàng.");
      },
      onError: (err) => {
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        if (err instanceof ApiError) {
          setBannerError(getErrorMessage(err.code, err.message));
          return;
        }
        setBannerError(getErrorMessage("IMAGE_UPLOAD_FAILED"));
      },
    });
  };

  const displayUrl = previewUrl ?? bannerUrl;

  return (
    <Card className="p-5 md:p-6 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-h3 text-text">Ảnh bìa cửa hàng</h2>
          <p className="text-small text-text-secondary">
            Định dạng JPG, PNG hoặc WEBP, dung lượng tối đa 5 MB. Tỉ lệ khuyên dùng 16:5.
          </p>
        </div>

        <div className="shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-label="Tải lên ảnh bìa cửa hàng"
            onChange={handleFileChange}
          />
          <Button
            type="button"
            variant="outline"
            size="md"
            loading={uploadMutation.isPending}
            leftIcon={<ImagePlus className="size-4" aria-hidden="true" />}
            onClick={() => fileInputRef.current?.click()}
          >
            {bannerUrl ? "Đổi ảnh bìa" : "Tải ảnh bìa"}
          </Button>
        </div>
      </div>

      {bannerError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-bg p-3 text-small text-danger-strong"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{bannerError}</span>
        </div>
      )}

      <div className="relative h-36 sm:h-48 w-full overflow-hidden rounded-xl border border-border-subtle bg-surface-subtle">
        {displayUrl ? (
          <SafeImage
            src={displayUrl}
            alt={`Ảnh bìa ${shopName}`}
            fill
            sizes="(max-width: 960px) 100vw, 960px"
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 bg-primary-50/70 text-text-tertiary">
            <Store className="size-9 text-primary-600/40" aria-hidden="true" />
            <span className="text-caption">Chưa có ảnh bìa cửa hàng</span>
          </div>
        )}
      </div>
    </Card>
  );
}
