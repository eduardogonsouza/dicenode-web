import { apiFetch } from "@/api/client";
import { rollListSchema } from "@/utils/dice/schema";
import { storageUsageSchema, userProfileSchema } from "@/utils/profile/schema";
import type { ProfileSection } from "@/types/profile";

export function getOwnProfile() {
  return apiFetch("/profile/details", userProfileSchema);
}

export function saveProfileSection(section: ProfileSection, body: unknown) {
  return apiFetch(`/profile/details/${section}`, userProfileSchema, { method: "PUT", body });
}

export function getUserProfile(userId: string) {
  return apiFetch(`/users/${userId}/profile`, userProfileSchema);
}

export async function listUserRolls(userId: string, before?: string) {
  const query = before ? `?before=${encodeURIComponent(before)}` : "";
  return (await apiFetch(`/users/${userId}/rolls${query}`, rollListSchema)).rolls;
}

export function getStorageUsage() {
  return apiFetch("/storage", storageUsageSchema);
}
