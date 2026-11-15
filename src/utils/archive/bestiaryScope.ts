import type { Campaign } from "@/types/campaigns";

export const COLLECTION = "colecao";

export function masteredScope(scope: Campaign | null) {
  return scope?.role === "master" ? scope : null;
}

export function scopeOptions(campaigns: readonly Campaign[]) {
  return [
    { value: COLLECTION, label: "Coleção" },
    ...campaigns
      .filter(({ role }) => role === "master")
      .map(({ id, name }) => ({ value: id, label: name })),
  ];
}
