import { apiRequest } from "@/lib/api/client";
import type { EmailPreferences } from "@/lib/api/contract";

export interface UpdateEmailPreferencesPayload {
  leaderEndingSoonEmail: boolean;
  watchlistOpeningSoonEmail: boolean;
  newReviewEmail: boolean;
  savedSearchEmail: boolean;
}

export async function getEmailPreferences(): Promise<EmailPreferences> {
  return apiRequest<EmailPreferences>({
    method: "GET",
    url: "/me/email-preferences",
  });
}

export async function updateEmailPreferences(
  payload: UpdateEmailPreferencesPayload
): Promise<EmailPreferences> {
  return apiRequest<EmailPreferences>({
    method: "PUT",
    url: "/me/email-preferences",
    data: payload,
  });
}
