import { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import { apiUrl, sendRequest } from "@/lib/api/http";
import { profileSchema, sessionSchema } from "@/lib/session/schema";
import { clearSession, getSession, saveSession } from "@/lib/session/store";
import type { OAuthProvider, SignUpInput } from "@/types/auth";

const signUpResponse = z.object({ emailVerificationRequired: z.boolean() });
const nothing = z.unknown();

const oneTimeRequests = new Map<string, Promise<void>>();

async function startSession(path: string, body: unknown) {
  saveSession(await sendRequest(path, sessionSchema, { method: "POST", body }));
}

export function signIn(email: string, password: string) {
  return startSession("/auth/login", { email, password });
}

export async function signUp({ email, password, displayName }: SignUpInput) {
  const { emailVerificationRequired } = await sendRequest("/auth/register", signUpResponse, {
    method: "POST",
    body: { email, password, displayName: displayName || undefined },
  });
  if (!emailVerificationRequired) {
    await signIn(email, password);
  }
  return { emailVerificationRequired };
}

function startSessionOnce(path: string, body: Record<string, string>, key: string) {
  let request = oneTimeRequests.get(`${path}:${key}`);
  if (!request) {
    request = startSession(path, body).catch((error: unknown) => {
      oneTimeRequests.delete(`${path}:${key}`);
      throw error;
    });
    oneTimeRequests.set(`${path}:${key}`, request);
  }
  return request;
}

export function verifyEmail(token: string) {
  return startSessionOnce("/auth/verify", { token }, token);
}

export async function resendVerification(email: string) {
  await sendRequest("/auth/verify/resend", nothing, { method: "POST", body: { email } });
}

export async function requestPasswordReset(email: string) {
  await sendRequest("/auth/password/forgot", nothing, { method: "POST", body: { email } });
}

export function resetPassword(token: string, password: string) {
  return startSession("/auth/password/reset", { token, password });
}

export function exchangeOAuthCode(code: string) {
  return startSessionOnce("/auth/oauth/exchange", { code }, code);
}

export function oauthStartUrl(provider: OAuthProvider, returnTo: string, chooseAccount = false) {
  const query = new URLSearchParams({ redirect: returnTo });
  if (chooseAccount) {
    query.set("chooseAccount", "true");
  }
  return apiUrl(`/auth/oauth/${provider}?${query}`);
}

export async function signOut() {
  const session = getSession();
  clearSession();
  if (session) {
    await sendRequest("/auth/logout", nothing, {
      method: "POST",
      body: { refreshToken: session.refreshToken },
    }).catch(() => undefined);
  }
}

export async function syncProfile() {
  if (!getSession()) {
    return;
  }
  const profile = await apiFetch("/profile", profileSchema).catch(() => null);
  const session = getSession();
  if (profile && session) {
    saveSession({ ...session, profile });
  }
}
