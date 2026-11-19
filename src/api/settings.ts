import { z } from "zod";
import { apiFetch } from "@/api/client";
import { sendRequest } from "@/api/http";
import { profileSchema, sessionSchema } from "@/utils/session/schema";
import { clearSession, getSession, saveSession } from "@/utils/session/store";
import type { PasswordChange, PlayStyle, Profile } from "@/types/auth";

const nothing = z.unknown();

export function keepProfile(profile: Profile) {
  const session = getSession();
  if (session) {
    saveSession({ ...session, profile: { ...session.profile, ...profile } });
  }
  return profile;
}

export async function updateDisplayName(displayName: string | null) {
  return keepProfile(
    await apiFetch("/profile", profileSchema, { method: "PATCH", body: { displayName } }),
  );
}

export async function setPlayStyle(playStyle: PlayStyle) {
  return keepProfile(
    await apiFetch("/profile/play-style", profileSchema, { method: "PUT", body: { playStyle } }),
  );
}

export async function changePassword({ currentPassword, newPassword }: PasswordChange) {
  saveSession(
    await apiFetch("/auth/password", sessionSchema, {
      method: "PATCH",
      body: { currentPassword: currentPassword || undefined, newPassword },
    }),
  );
}

export async function signOutEverywhere() {
  const session = getSession();
  clearSession();
  if (session) {
    await sendRequest("/auth/logout", nothing, {
      method: "POST",
      body: { refreshToken: session.refreshToken, all: true },
    }).catch(() => undefined);
  }
}

export async function deleteAccount(confirmEmail: string) {
  await apiFetch("/profile", nothing, { method: "DELETE", body: { confirmEmail } });
  clearSession();
}
