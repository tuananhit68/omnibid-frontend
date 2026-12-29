import { apiRequest } from "@/lib/api/client";
import type {
  AdminBanUserResponse,
  AdminUnbanUserResponse,
  AdminUser,
  MyStrikesResponse,
  Page,
  UserStrike,
} from "@/lib/api/contract";
import type {
  AddUserStrikePayload,
  AdminUsersParams,
  BanUserPayload,
  RevokeUserStrikePayload,
  UnbanUserPayload,
} from "./types";

export function getAdminUsers(params: AdminUsersParams): Promise<Page<AdminUser>> {
  return apiRequest<Page<AdminUser>>({
    url: "/admin/users",
    method: "GET",
    params: {
      keyword: params.keyword || undefined,
      status: params.status || undefined,
      role: params.role || undefined,
      page: params.page ?? 0,
      size: params.size ?? 20,
      sort: params.sort ?? "createdAt,desc",
    },
  });
}

export function banAdminUser({
  userId,
  reason,
}: BanUserPayload): Promise<AdminBanUserResponse> {
  return apiRequest<AdminBanUserResponse>({
    url: `/admin/users/${userId}/ban`,
    method: "POST",
    data: reason ? { reason } : {},
  });
}

export function unbanAdminUser({
  userId,
  reason,
  resetWarnings,
}: UnbanUserPayload): Promise<AdminUnbanUserResponse> {
  return apiRequest<AdminUnbanUserResponse>({
    url: `/admin/users/${userId}/unban`,
    method: "POST",
    data: {
      ...(reason ? { reason } : {}),
      ...(resetWarnings !== undefined ? { resetWarnings } : {}),
    },
  });
}

export function getAdminUserStrikes(userId: number): Promise<MyStrikesResponse> {
  return apiRequest<MyStrikesResponse>({
    url: `/admin/users/${userId}/strikes`,
    method: "GET",
  });
}

export function addAdminUserStrike({
  userId,
  reasonDetail,
}: AddUserStrikePayload): Promise<UserStrike> {
  return apiRequest<UserStrike>({
    url: `/admin/users/${userId}/strikes`,
    method: "POST",
    data: { reasonDetail },
  });
}

export function revokeAdminUserStrike({
  userId,
  strikeId,
  revokeReason,
}: RevokeUserStrikePayload): Promise<UserStrike> {
  return apiRequest<UserStrike>({
    url: `/admin/users/${userId}/strikes/${strikeId}/revoke`,
    method: "POST",
    data: revokeReason ? { revokeReason } : {},
  });
}
