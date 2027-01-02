"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  downloadAdminCsv,
  type AdminCsvExportParams,
  type AdminExportResource,
} from "./csv-export";

export interface CsvExportButtonProps {
  resource: AdminExportResource;
  params?: AdminCsvExportParams;
  label?: string;
  size?: "sm" | "md";
  className?: string;
}

export function CsvExportButton({
  resource,
  params,
  label = "Xuất CSV",
  size = "md",
  className,
}: CsvExportButtonProps) {
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);

  const handleExport = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const { filename, truncated } = await downloadAdminCsv(resource, params);
      if (truncated) {
        toast.info(
          "Đã tải về tệp CSV (giới hạn 5.000 dòng mới nhất — hãy thu hẹp bộ lọc để xuất đầy đủ)."
        );
      } else {
        toast.success(`Đã tải về tệp ${filename}.`);
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Không thể xuất tệp CSV. Vui lòng thử lại."
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      disabled={downloading}
      aria-busy={downloading || undefined}
      onClick={() => void handleExport()}
      leftIcon={
        downloading ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="size-4" aria-hidden="true" />
        )
      }
      className={className}
    >
      {downloading ? "Đang xuất..." : label}
    </Button>
  );
}
