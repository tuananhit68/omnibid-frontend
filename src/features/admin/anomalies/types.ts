import type { AnomalySeverity, AnomalyType } from "@/types/enums";

export interface AdminAnomaliesParams {
  type?: AnomalyType | "";
  minSeverity?: AnomalySeverity | "";
  limit?: number;
}
