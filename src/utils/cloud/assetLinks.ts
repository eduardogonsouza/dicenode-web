import { z } from "zod";
import { readStored, writeStored } from "@/utils/storage";

const assetLinksSchema = z.record(z.string(), z.string());

let storageKey: string | null = null;
let links: Record<string, string> = {};
let epoch = 0;
const forgottenListeners = new Set<(key: string) => void>();

function readLinks(): Record<string, string> {
  return storageKey ? { ...(readStored(storageKey, assetLinksSchema) ?? {}) } : {};
}

export function bindAssetLinks(userId: string | null): void {
  epoch += 1;
  storageKey = userId ? `dicenode-assets:${userId}` : null;
  links = readLinks();
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (storageKey && event.key === storageKey) {
      links = readLinks();
    }
  });
}

export function assetLinksEpoch(): number {
  return epoch;
}

export function linkedAssetId(key: string): string | undefined {
  return links[key];
}

export function linkAsset(key: string, assetId: string): void {
  if (links[key] === assetId) {
    return;
  }
  links[key] = assetId;
  if (storageKey) {
    writeStored(storageKey, links);
  }
}

export function forgetAsset(key: string): void {
  if (!(key in links)) {
    return;
  }
  delete links[key];
  if (storageKey) {
    writeStored(storageKey, links);
  }
  forgottenListeners.forEach((listener) => listener(key));
}

export function forgetAssetById(assetId: string): void {
  const target = assetId.toLowerCase();
  const keys = Object.entries(links)
    .filter(([, id]) => id.toLowerCase() === target)
    .map(([key]) => key);
  for (const key of keys) {
    forgetAsset(key);
  }
}

export function onAssetForgotten(listener: (key: string) => void): () => void {
  forgottenListeners.add(listener);
  return () => {
    forgottenListeners.delete(listener);
  };
}
