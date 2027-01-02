"use client";

import { Select } from "@/components/ui/Select";
import {
  REPORT_RESOLVE_ACTION_LABEL,
  ReportResolveAction,
} from "@/types/enums";

export interface ReportResolveActionFieldsProps {
  decision: "RESOLVED" | "REJECTED";
  action: ReportResolveAction;
  allowedActions: ReportResolveAction[];
  error?: string;
  onChange: (next: ReportResolveAction) => void;
}

export function ReportResolveActionFields({
  decision,
  action,
  allowedActions,
  error,
  onChange,
}: ReportResolveActionFieldsProps) {
  if (decision !== "RESOLVED" || allowedActions.length <= 1) {
    return null;
  }

  const options = allowedActions.map((val) => ({
    value: val,
    label: REPORT_RESOLVE_ACTION_LABEL[val],
  }));

  return (
    <div className="space-y-1.5">
      <Select
        label="Hành động xử lý kèm theo"
        value={action}
        options={options}
        error={error}
        onChange={(e) => onChange(e.target.value as ReportResolveAction)}
      />
      {action !== ReportResolveAction.NONE && (
        <p className="text-caption text-warning-strong">
          Ghi chú xử lý bên dưới (5–500 ký tự) sẽ được dùng làm lý do thực thi
          hành động nhanh và lưu vào nhật ký quản trị.
        </p>
      )}
    </div>
  );
}
