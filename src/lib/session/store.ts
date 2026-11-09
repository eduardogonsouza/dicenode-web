import { useSyncExternalStore } from "react";
import { readStored, removeStored, writeStored } from "@/lib/storage";
import type { Session } from "@/types/session";
import { sessionSchema } from "./schema";

const STORAGE_KEY = "dicenode-session";

const listeners = new Set<() => void>();

function readSession(): Session | null {
  return readStored(STORAGE_KEY, sessionSchema);
}

let current = readSession();

function publish(next: Session | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

export function getSession(): Session | null {
  return current;
}

export function reloadSession(): Session | null {
  const stored = readSession();
  if (stored?.refreshToken !== current?.refreshToken) {
    publish(stored);
  }
  return current;
}

export function saveSession(session: Session) {
  writeStored(STORAGE_KEY, session);
  publish(session);
}

export function clearSession() {
  removeStored(STORAGE_KEY);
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
