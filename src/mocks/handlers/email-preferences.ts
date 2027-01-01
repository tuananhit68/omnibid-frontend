import type { EmailPreferences } from "@/lib/api/contract";
import { UserRole } from "@/types/enums";
import { requireMockAuth } from "../auth";
import { mockNowIso } from "../db";
import { mockError } from "../errors";

const DEFAULT_PREFS: EmailPreferences = {
  leaderEndingSoonEmail: true,
  watchlistOpeningSoonEmail: true,
  newReviewEmail: true,
  savedSearchEmail: false,
  updatedAt: null,
};

const EMAIL_PREFS_BY_USER = new Map<number, EmailPreferences>();

export function handleGetEmailPreferences(
  authHeader: string | undefined
): EmailPreferences {
  const user = requireMockAuth(authHeader, [UserRole.USER]);
  return EMAIL_PREFS_BY_USER.get(user.id) ?? { ...DEFAULT_PREFS };
}

export function handleUpdateEmailPreferences(
  authHeader: string | undefined,
  body: Record<string, unknown>
): EmailPreferences {
  const user = requireMockAuth(authHeader, [UserRole.USER]);

  if (
    typeof body.leaderEndingSoonEmail !== "boolean" ||
    typeof body.watchlistOpeningSoonEmail !== "boolean" ||
    typeof body.newReviewEmail !== "boolean" ||
    typeof body.savedSearchEmail !== "boolean"
  ) {
    throw mockError("VALIDATION_ERROR", "Dữ liệu tùy chọn email không hợp lệ");
  }

  const updated: EmailPreferences = {
    leaderEndingSoonEmail: body.leaderEndingSoonEmail,
    watchlistOpeningSoonEmail: body.watchlistOpeningSoonEmail,
    newReviewEmail: body.newReviewEmail,
    savedSearchEmail: body.savedSearchEmail,
    updatedAt: mockNowIso(),
  };

  EMAIL_PREFS_BY_USER.set(user.id, updated);
  return updated;
}
