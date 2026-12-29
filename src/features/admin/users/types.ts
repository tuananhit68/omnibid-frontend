import type { UserRole, UserStatus } from "@/types/enums";

export interface AdminUsersParams {
  keyword?: string;
  status?: UserStatus | "";
  role?: UserRole | "";
  page?: number;
  size?: number;
  sort?: string;
}

export interface BanUserPayload {
  userId: number;
  reason?: string;
}

export interface UnbanUserPayload {
  userId: number;
  reason?: string;
  resetWarnings?: boolean;
}

export interface AddUserStrikePayload {
  userId: number;
  reasonDetail: string;
}

export interface RevokeUserStrikePayload {
  userId: number;
  strikeId: number;
  revokeReason?: string;
}
