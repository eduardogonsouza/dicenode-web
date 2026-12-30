import { z } from "zod";
import { apiFetch } from "@/api/client";
import { apiUrl, sendRequest } from "@/api/http";
import { createId } from "@/utils/id";
import { profileSchema, sessionSchema } from "@/utils/session/schema";
import { clearSession, getSession, saveSession } from "@/utils/session/store";
import { readStored, removeStored, writeStored } from "@/utils/storage";
import type { OAuthProvider, Session, SignUpInput } from "@/types/auth";

const LOGIN_BROWSER_KEY = "dicenode-login-browser";
const SIGN_UP_EMAIL_KEY = "dicenode-signup-email";
const signUpResponse = z.object({ emailVerificationRequired: z.boolean() });
const linkSessionSchema = sessionSchema.extend({ sameBrowser: z.boolean().optional() });
const nothing = z.unknown();

type LinkSession = z.output<typeof linkSessionSchema>;

const oneTimeRequests = new Map<string, Promise<Session | null>>();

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
  if (emailVerificationRequired) {
    rememberSignUpEmail(email);
  } else {
    await signIn(email, password);
  }
  return { emailVerificationRequired };
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

function rememberSignUpEmail(email: string) {
  writeStored(SIGN_UP_EMAIL_KEY, normalizeEmail(email));
}

function signedUpHere({ profile }: Session) {
  return readStored(SIGN_UP_EMAIL_KEY, z.string()) === normalizeEmail(profile.email);
}

async function openLink(
  path: string,
  body: Record<string, string>,
  startedHere: (session: LinkSession) => boolean,
): Promise<Session | null> {
  const session = await sendRequest(path, linkSessionSchema, { method: "POST", body });
  if (!startedHere(session) && getSession()?.profile.id !== session.profile.id) {
    return session;
  }
  acceptSession(session);
  return null;
}

export function acceptSession(session: Session) {
  saveSession(sessionSchema.parse(session));
  if (signedUpHere(session)) {
    removeStored(SIGN_UP_EMAIL_KEY);
  }
}

function openLinkOnce(
  path: string,
  body: Record<string, string>,
  key: string,
  startedHere: (session: LinkSession) => boolean,
) {
  let request = oneTimeRequests.get(`${path}:${key}`);
  if (!request) {
    request = openLink(path, body, startedHere).catch((error: unknown) => {
      oneTimeRequests.delete(`${path}:${key}`);
      throw error;
    });
    oneTimeRequests.set(`${path}:${key}`, request);
  }
  return request;
}

export function verifyEmail(token: string) {
  return openLinkOnce("/auth/verify", { token }, token, signedUpHere);
}

export async function resendVerification(email: string) {
  await sendRequest("/auth/verify/resend", nothing, { method: "POST", body: { email } });
  rememberSignUpEmail(email);
}

export async function requestPasswordReset(email: string) {
  await sendRequest("/auth/password/forgot", nothing, { method: "POST", body: { email } });
}

export function resetPassword(token: string, password: string) {
  return startSession("/auth/password/reset", { token, password });
}

const storedLoginBrowser = () => readStored(LOGIN_BROWSER_KEY, z.string().min(1));

function loginBrowser() {
  const known = storedLoginBrowser();
  if (known) return known;
  const created = createId("login");
  writeStored(LOGIN_BROWSER_KEY, created);
  return created;
}

export function exchangeOAuthCode(code: string) {
  return openLinkOnce(
    "/auth/oauth/exchange",
    { code, browser: storedLoginBrowser() ?? "" },
    code,
    ({ sameBrowser }) => sameBrowser === true,
  );
}

export function oauthStartUrl(provider: OAuthProvider, returnTo: string, chooseAccount = false) {
  const query = new URLSearchParams({ redirect: returnTo, browser: loginBrowser() });
  if (chooseAccount) {
    query.set("chooseAccount", "true");
  }
  return apiUrl(`/auth/oauth/${provider}?${query}`);
}

export async function signOut() {
  const session = getSession();
  clearSession();
  if (session) {
    await revokeSession(session);
  }
}

export async function revokeSession({ refreshToken }: Session) {
  await sendRequest("/auth/logout", nothing, { method: "POST", body: { refreshToken } }).catch(
    () => undefined,
  );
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
