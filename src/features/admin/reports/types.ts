import type {
  ReportResolveAction,
  ReportStatus,
  ReportTargetType,
} from "@/types/enums";

export type { ReportResolveAction, ReportTargetType };

export interface AdminReportsParams {
  status?: ReportStatus | "";
  targetType?: ReportTargetType | "";
  page?: number;
  size?: number;
  sort?: string;
}

export interface ResolveReportPayload {
  reportId: number;
  decision: "RESOLVED" | "REJECTED";
  note: string;
  action?: ReportResolveAction;
}
