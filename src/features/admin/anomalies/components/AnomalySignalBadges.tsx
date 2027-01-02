"use client";

import { AlertTriangle, ShieldAlert } from "lucide-react";
import type { AdminAnomalySignal } from "@/lib/api/contract";
import {
  ANOMALY_SEVERITY_META,
  ANOMALY_TYPE_LABEL,
  AnomalySeverity,
} from "@/types/enums";

const SEVERITY_PILL_CLASS: Record<AnomalySeverity, string> = {
  [AnomalySeverity.HIGH]:
    "border-danger-border bg-danger-bg text-danger-strong",
  [AnomalySeverity.MEDIUM]:
    "border-warning-border bg-warning-bg text-warning-strong",
  [AnomalySeverity.LOW]:
    "border-border bg-neutral-bg text-neutral",
};

export function AnomalySeverityBadge({
  severity,
  score,
}: {
  severity: AnomalySeverity;
  score?: number;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-caption font-semibold whitespace-nowrap tabular ${SEVERITY_PILL_CLASS[severity]}`}
    >
      <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
      <span>Mức {ANOMALY_SEVERITY_META[severity].label}</span>
      {score !== undefined && <span>· Điểm {score}</span>}
    </span>
  );
}

export function AnomalySignalBadges({
  signals,
}: {
  signals: AdminAnomalySignal[];
}) {
  if (signals.length === 0) return null;

  return (
    <ul className="space-y-2">
      {signals.map((sig, idx) => (
        <li
          key={`${sig.type}-${idx}`}
          className="flex flex-col gap-1 rounded-lg border border-border-subtle bg-surface-subtle/70 px-3 py-2 text-small sm:flex-row sm:items-start sm:justify-between"
        >
          <div className="min-w-0 space-y-0.5">
            <p className="inline-flex items-center gap-1.5 font-semibold text-text">
              <AlertTriangle
                className="size-3.5 shrink-0 text-warning-strong"
                aria-hidden="true"
              />
              <span>{sig.label || ANOMALY_TYPE_LABEL[sig.type]}</span>
            </p>
            <p className="text-caption text-text-secondary">{sig.detail}</p>
          </div>
          <span
            className={`self-start shrink-0 rounded-full border px-2 py-0.5 text-caption font-medium whitespace-nowrap ${SEVERITY_PILL_CLASS[sig.severity]}`}
          >
            {ANOMALY_SEVERITY_META[sig.severity].label}
          </span>
        </li>
      ))}
    </ul>
  );
}
