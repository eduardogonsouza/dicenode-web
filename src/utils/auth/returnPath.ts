import { z } from "zod";
import { parseJson, readStored, removeStored, writeStored } from "@/utils/storage";

export const HOME_PATH = "/campanhas";

const MAX_RETURN_PATH_LENGTH = 2_048;
const SAFE_ORIGIN = "https://dicenode.invalid";
const PENDING_INVITE_KEY = "dicenode-pending-invite";
const PENDING_INVITE_MAX_AGE_MS = 24 * 60 * 60 * 1_000;
const CLOCK_SKEW_MS = 60_000;
const INVITE_TOKEN = /^[0-9a-f]{64}$/;
const pendingInvite = z.object({ token: z.string().regex(INVITE_TOKEN), savedAt: z.number() });

function decodes(candidate: string): string | null {
  try {
    return decodeURIComponent(candidate);
  } catch {
    return null;
  }
}

function hasUnsafeCharacter(value: string): boolean {
  return [...value].some((character) => {
    const code = character.charCodeAt(0);
    return code < 0x20 || code === 0x7f || character === "\\";
  });
}

export function safeReturnPath(candidate: unknown, fallback = HOME_PATH): string {
  if (
    typeof candidate !== "string" ||
    candidate.length > MAX_RETURN_PATH_LENGTH ||
    !candidate.startsWith("/") ||
    hasUnsafeCharacter(candidate)
  ) {
    return fallback;
  }
  const decoded = decodes(candidate);
  if (decoded === null || decoded.startsWith("//") || decoded.includes("\\")) {
    return fallback;
  }
  const url = new URL(candidate, SAFE_ORIGIN);
  if (url.origin !== SAFE_ORIGIN || url.pathname === "/" || url.pathname.startsWith("/auth/")) {
    return fallback;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function invitePath(token: string): string {
  return `/convite/${token}`;
}

export function rememberPendingInvite(token: string, now = Date.now()) {
  if (INVITE_TOKEN.test(token)) {
    writeStored(PENDING_INVITE_KEY, { token, savedAt: now });
  }
}

export function forgetPendingInvite() {
  removeStored(PENDING_INVITE_KEY);
}

export function readPendingInvite(raw: string | null, now = Date.now()): string | null {
  return freshInvite(parseJson(raw, pendingInvite), now);
}

function freshInvite(pending: z.output<typeof pendingInvite> | null, now: number): string | null {
  const fresh =
    pending !== null &&
    pending.savedAt <= now + CLOCK_SKEW_MS &&
    now - pending.savedAt < PENDING_INVITE_MAX_AGE_MS;
  return fresh ? pending.token : null;
}

export function readFromState(state: unknown): unknown {
  return typeof state === "object" && state !== null && "from" in state ? state.from : undefined;
}

export function hasPendingInvite(): boolean {
  return storedPendingInvite() !== null;
}

function storedPendingInvite(): string | null {
  return freshInvite(readStored(PENDING_INVITE_KEY, pendingInvite), Date.now());
}

export function returnPathAfterSignIn(requested: unknown): string {
  const pending = storedPendingInvite();
  return safeReturnPath(requested, pending ? invitePath(pending) : HOME_PATH);
}
