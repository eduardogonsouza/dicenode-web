import { ApiError, sendRequest } from "@/lib/api/http";
import type { Session } from "@/types/session";
import { sessionSchema } from "./schema";
import { clearSession, getSession, reloadSession, saveSession } from "./store";

const REFRESH_LOCK = "dicenode-refresh";
const EXPIRY_MARGIN_MS = 60_000;

let pending: Promise<Session | null> | null = null;

export function isFresh(session: Session, now = Date.now()): boolean {
  return session.expiresAt - EXPIRY_MARGIN_MS > now;
}

function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  return "locks" in navigator ? navigator.locks.request(REFRESH_LOCK, task) : task();
}

async function rotate(staleRefreshToken: string): Promise<Session | null> {
  const stored = reloadSession();
  if (!stored || stored.refreshToken !== staleRefreshToken) {
    return stored;
  }
  try {
    const renewed = await sendRequest("/auth/refresh", sessionSchema, {
      method: "POST",
      body: { refreshToken: stored.refreshToken },
    });
    saveSession(renewed);
    return renewed;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      clearSession();
      return null;
    }
    throw error;
  }
}

export function refreshSession(staleRefreshToken: string): Promise<Session | null> {
  pending ??= withRefreshLock(() => rotate(staleRefreshToken)).finally(() => {
    pending = null;
  });
  return pending;
}

export async function freshSession(): Promise<Session | null> {
  const session = getSession();
  if (!session || isFresh(session)) {
    return session;
  }
  return refreshSession(session.refreshToken);
}
