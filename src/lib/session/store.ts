import { useSyncExternalStore } from "react";
import type { Session } from "@/types/session";
import { sessionSchema } from "./schema";

const STORAGE_KEY = "dicenode-session";

const listeners = new Set<() => void>();

function readStored(): Session | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? sessionSchema.safeParse(JSON.parse(raw)) : null;
    return parsed?.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function writeStored(session: Session | null) {
  try {
    if (session) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    return;
  }
}

let current = readStored();

function publish(next: Session | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

export function getSession(): Session | null {
  return current;
}

export function reloadSession(): Session | null {
  const stored = readStored();
  if (stored?.refreshToken !== current?.refreshToken) {
    publish(stored);
  }
  return current;
}

export function saveSession(session: Session) {
  writeStored(session);
  publish(session);
}

export function clearSession() {
  writeStored(null);
  publish(null);
}

export function onSessionChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY || event.key === null) {
    reloadSession();
  }
});

export function useSession(): Session | null {
  return useSyncExternalStore(onSessionChange, getSession, () => null);
}
