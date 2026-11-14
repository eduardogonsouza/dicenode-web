import { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import { sendRequest } from "@/lib/api/http";
import { profileSchema, sessionSchema } from "@/lib/session/schema";
import { clearSession, getSession, saveSession } from "@/lib/session/store";
import type { PasswordChange } from "@/types/auth";
import type { PlayStyle, Profile } from "@/types/session";

const nothing = z.unknown();

function keepProfile(profile: Profile) {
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
