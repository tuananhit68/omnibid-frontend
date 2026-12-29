"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { AdminCategory } from "@/lib/api/contract";
import { isApiError } from "@/lib/api/types";
import { isOtherCategory } from "@/lib/category";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import {
  ALLOWED_CATEGORY_ICONS,
  CategoryIcon,
} from "@/components/ui/CategoryIcon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { useCreateAdminCategory, useUpdateAdminCategory } from "../hooks";
import {
  adminCategorySchema,
  slugifyVietnamese,
  type AdminCategoryFormValues,
} from "../schemas";

export interface CategoryFormModalProps {
  open: boolean;
  category: AdminCategory | null;
  allCategories?: AdminCategory[];
  onClose: () => void;
}

export function CategoryFormModal({
  open,
  category,
  allCategories = [],
  onClose,
}: CategoryFormModalProps) {
  const toast = useToast();
  const isEdit = category !== null;
  const isSystemCategory = isEdit && isOtherCategory(category);
  const hasChildren = useMemo(() => {
    if (!category) return false;
    if ((category.childCount ?? 0) > 0) return true;
    return allCategories.some((c) => c.parentId === category.id);
  }, [category, allCategories]);

  const parentOptions = useMemo(
    () =>
      allCategories
        .filter(
          (c) =>
            c.parentId == null &&
            !isOtherCategory(c) &&
            c.id !== category?.id
        )
        .sort(
          (a, b) =>
            (a.displayOrder ?? 0) - (b.displayOrder ?? 0) ||
            a.name.localeCompare(b.name, "vi")
        ),
    [allCategories, category?.id]
  );

  const [slugTouched, setSlugTouched] = useState(isEdit);

  const createMutation = useCreateAdminCategory();
  const updateMutation = useUpdateAdminCategory();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    control,
    formState: { errors },
  } = useForm<AdminCategoryFormValues>({
    resolver: zodResolver(adminCategorySchema),
    defaultValues: {
      name: category?.name ?? "",
      slug: category?.slug ?? "",
      icon: category?.icon ?? "tag",
      parentId: category?.parentId ?? null,
      displayOrder: category?.displayOrder ?? (isSystemCategory ? 999 : 0),
    },
  });

  const selectedIcon = useWatch({ control, name: "icon" });
  const selectedParentId = useWatch({ control, name: "parentId" });

  useEffect(() => {
    if (!open) return;
    reset({
      name: category?.name ?? "",
      slug: category?.slug ?? "",
      icon: category?.icon ?? "tag",
      parentId: category?.parentId ?? null,
      displayOrder: category?.displayOrder ?? (isSystemCategory ? 999 : 0),
    });
  }, [open, category, isSystemCategory, reset]);

  const handleClose = () => {
    setSlugTouched(false);
    onClose();
  };

  const onSubmit = (values: AdminCategoryFormValues) => {
    const fallbackOrder = category?.displayOrder ?? (isSystemCategory ? 999 : 0);
    const displayOrder =
      typeof values.displayOrder === "number" &&
      !Number.isNaN(values.displayOrder)
        ? values.displayOrder
        : fallbackOrder;

    const payload = isSystemCategory
      ? {
          name: values.name.trim(),
          icon: values.icon || null,
          displayOrder,
        }
      : {
          name: values.name.trim(),
          slug: values.slug.trim().toLowerCase(),
          icon: values.icon || null,
          parentId: hasChildren ? null : (values.parentId ?? null),
          displayOrder,
        };

    const handleApiError = (err: unknown) => {
      if (isApiError(err)) {
        if (err.fieldErrors) {
          for (const [field, message] of Object.entries(err.fieldErrors)) {
            if (
              field === "name" ||
              field === "slug" ||
              field === "icon" ||
              field === "parentId" ||
              field === "displayOrder"
            ) {
              setError(field, { message });
            }
          }
          return;
        }
        toast.error(err.message);
        return;
      }
      toast.error("Không thể lưu danh mục. Vui lòng thử lại.");
    };

    if (isEdit && category) {
      updateMutation.mutate(
        { id: category.id, payload },
        {
          onSuccess: () => {
            toast.success("Đã cập nhật danh mục.");
            handleClose();
          },
          onError: handleApiError,
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          toast.success("Đã thêm danh mục mới.");
          handleClose();
        },
        onError: handleApiError,
      });
    }
  };

  const nameReg = register("name");
  const slugReg = register("slug");
  const lockParentSelect = isSystemCategory || hasChildren;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isEdit ? "Chỉnh sửa danh mục" : "Thêm danh mục mới"}
      maxWidth="md"
      footer={
        <>
          <Button
            variant="secondary"
            size="md"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Hủy
          </Button>
          <Button
            variant="primary"
            size="md"
            type="submit"
            form="admin-category-form"
            loading={isSubmitting}
          >
            {isEdit ? "Lưu thay đổi" : "Tạo danh mục"}
          </Button>
        </>
      }
    >
      <form
        id="admin-category-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
      >
        <Input
          label="Tên danh mục *"
          placeholder="Ví dụ: Đồng hồ cơ"
          error={errors.name?.message}
          {...nameReg}
          onChange={(e) => {
            nameReg.onChange(e);
            if (!isEdit && !slugTouched) {
              setValue("slug", slugifyVietnamese(e.target.value), {
                shouldValidate: false,
              });
            }
          }}
        />

        <Input
          label="Slug *"
          placeholder="vi-du-dong-ho-co"
          disabled={isSystemCategory}
          hint={
            isSystemCategory
              ? "Không thể đổi slug của danh mục hệ thống."
              : "Tự động gợi ý từ tên; chỉ gồm chữ thường không dấu, số và dấu gạch ngang."
          }
          error={errors.slug?.message}
          {...slugReg}
          onChange={(e) => {
            if (isSystemCategory) return;
            setSlugTouched(true);
            slugReg.onChange(e);
          }}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Danh mục cha"
            disabled={lockParentSelect || isSubmitting}
            value={selectedParentId ? String(selectedParentId) : ""}
            hint={
              isSystemCategory
                ? "Danh mục hệ thống không thể thuộc danh mục cha."
                : hasChildren
                  ? "Danh mục đang có danh mục con nên phải giữ ở cấp 1."
                  : "Để trống nếu đây là danh mục cha cấp 1."
            }
            error={errors.parentId?.message}
            options={[
              { value: "", label: "Không có (Danh mục cha cấp 1)" },
              ...parentOptions.map((p) => ({
                value: String(p.id),
                label: p.name,
              })),
            ]}
            onChange={(e) => {
              const raw = e.target.value;
              setValue("parentId", raw ? Number(raw) : null, {
                shouldValidate: true,
              });
            }}
          />

          <Input
            label="Thứ tự hiển thị"
            type="number"
            min={0}
            max={9999}
            step={1}
            hint="Số nhỏ hiển thị trước trong cùng cấp."
            error={errors.displayOrder?.message}
            disabled={isSubmitting}
            {...register("displayOrder", { valueAsNumber: true })}
          />
        </div>

        <div>
          <span className="mb-2 block text-label font-medium text-text">
            Biểu tượng danh mục
          </span>
          <div
            className="grid grid-cols-4 gap-2 sm:grid-cols-8"
            role="radiogroup"
            aria-label="Chọn biểu tượng danh mục"
          >
            {ALLOWED_CATEGORY_ICONS.map((iconName) => {
              const active = selectedIcon === iconName;
              return (
                <button
                  key={iconName}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={iconName}
                  title={iconName}
                  onClick={() => setValue("icon", iconName)}
                  className={cn(
                    "flex h-11 items-center justify-center rounded-lg border transition-colors",
                    active
                      ? "border-primary-600 bg-primary-50 text-primary-600"
                      : "border-border-brand bg-surface text-text-secondary hover:bg-surface-subtle hover:text-text"
                  )}
                >
                  <CategoryIcon name={iconName} className="size-5" />
                </button>
              );
            })}
          </div>
          {errors.icon?.message && (
            <p className="mt-1 text-caption text-danger">{errors.icon.message}</p>
          )}
        </div>
      </form>
    </Modal>
  );
}
