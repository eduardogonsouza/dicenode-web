import { z } from "zod";
import { apiFetch } from "@/api/client";
import { sendRequest } from "@/api/http";
import { profileSchema, sessionSchema } from "@/utils/session/schema";
import { identitiesSchema, linkSchema } from "@/utils/settings/schema";
import { clearSession, getSession, saveSession } from "@/utils/session/store";
import type { OAuthProvider, PasswordChange, PlayStyle, Profile } from "@/types/auth";

const nothing = z.unknown();

export function keepProfile(profile: Profile) {
  const session = getSession();
  if (session) {
    saveSession({ ...session, profile: { ...session.profile, ...profile } });
  }
  return profile;
}

export async function getIdentities() {
  return (await apiFetch("/profile/identities", identitiesSchema)).identities;
}

export async function startLink(provider: OAuthProvider) {
  const { url } = await apiFetch(`/profile/identities/${provider}/start`, linkSchema, {
    method: "POST",
  });
  window.location.assign(url);
}

export async function completeLink(provider: OAuthProvider, state: string, code: string) {
  await apiFetch(`/profile/identities/${provider}/complete`, nothing, {
    method: "POST",
    body: { state, code },
  });
}

export async function unlink(provider: OAuthProvider) {
  await apiFetch(`/profile/identities/${provider}`, nothing, { method: "DELETE" });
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
