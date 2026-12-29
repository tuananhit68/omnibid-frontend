import type {
  AvatarResponse,
  MessageResponse,
  MyStrikesResponse,
  UserProfile,
  UserStrike,
} from "@/lib/api/contract";

export type {
  AvatarResponse,
  MessageResponse,
  MyStrikesResponse,
  UserProfile,
  UserStrike,
};

export interface UpdateProfileRequest {
  fullName: string;
  phoneNumber: string | null;
  address: string | null;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface SetPasswordRequest {
  newPassword: string;
  confirmPassword: string;
}
