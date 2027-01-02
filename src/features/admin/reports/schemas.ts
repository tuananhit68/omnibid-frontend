import { z } from "zod";
import type { ReportTargetSummary } from "@/lib/api/contract";
import { ProductStatus, ReportResolveAction } from "@/types/enums";

export const MODERATION_REASON_MIN = 5;
export const MODERATION_REASON_MAX = 500;

export const adminModerationReasonSchema = z
  .string()
  .trim()
  .min(
    MODERATION_REASON_MIN,
    `Lý do bắt buộc tối thiểu ${MODERATION_REASON_MIN} ký tự.`
  )
  .max(
    MODERATION_REASON_MAX,
    `Lý do tối đa ${MODERATION_REASON_MAX} ký tự.`
  );

export const resolveReportSchema = z
  .object({
    decision: z.enum(["RESOLVED", "REJECTED"], {
      message: "Vui lòng chọn kết luận xử lý.",
    }),
    action: z.enum([
      ReportResolveAction.NONE,
      ReportResolveAction.HIDE_REVIEW,
      ReportResolveAction.DEACTIVATE_SHOP,
      ReportResolveAction.HIDE_PRODUCT,
    ]),
    note: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập ghi chú xử lý.")
      .max(2000, "Ghi chú tối đa 2.000 ký tự."),
  })
  .superRefine((val, ctx) => {
    if (val.decision === "REJECTED" && val.action !== ReportResolveAction.NONE) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["action"],
        message: "Không thể kèm hành động nhanh khi bác bỏ báo cáo.",
      });
      return;
    }

    if (
      val.decision === "RESOLVED" &&
      val.action !== ReportResolveAction.NONE
    ) {
      if (val.note.length < MODERATION_REASON_MIN) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["note"],
          message: `Khi kèm hành động nhanh, ghi chú dùng làm lý do cần tối thiểu ${MODERATION_REASON_MIN} ký tự.`,
        });
      } else if (val.note.length > MODERATION_REASON_MAX) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["note"],
          message: `Khi kèm hành động nhanh, ghi chú dùng làm lý do tối đa ${MODERATION_REASON_MAX} ký tự.`,
        });
      }
    }
  });

export type ResolveReportFormValues = z.infer<typeof resolveReportSchema>;

/**
 * Xác định danh sách `ReportResolveAction` hợp lệ dựa trên đối tượng gắn với báo cáo.
 * Luôn bắt đầu bằng `NONE` ("Chỉ đóng báo cáo").
 */
export function getAllowedResolveActions(
  targets: ReportTargetSummary
): ReportResolveAction[] {
  const actions: ReportResolveAction[] = [ReportResolveAction.NONE];

  if (targets.review && !targets.review.isHidden) {
    actions.push(ReportResolveAction.HIDE_REVIEW);
  }
  if (targets.shop && targets.shop.isActive) {
    actions.push(ReportResolveAction.DEACTIVATE_SHOP);
  }
  if (
    targets.product &&
    targets.product.status !== ProductStatus.HIDDEN &&
    targets.product.status !== ProductStatus.SOLD
  ) {
    actions.push(ReportResolveAction.HIDE_PRODUCT);
  }

  return actions;
}
