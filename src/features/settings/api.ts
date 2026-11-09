import { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import { sendRequest } from "@/lib/api/http";
import { profileSchema, sessionSchema } from "@/lib/session/schema";
import { clearSession, getSession, saveSession } from "@/lib/session/store";
import type { PasswordChange } from "@/types/auth";

const nothing = z.unknown();

export async function updateDisplayName(displayName: string | null) {
  const profile = await apiFetch("/profile", profileSchema, {
    method: "PATCH",
    body: { displayName },
  });
  const session = getSession();
  if (session) {
    saveSession({ ...session, profile: { ...session.profile, ...profile } });
  }
  return profile;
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
