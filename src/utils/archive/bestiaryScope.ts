import type { Campaign } from "@/types/campaigns";

export function masteredScope(scope: Campaign | null) {
  return scope?.role === "master" ? scope : null;
}
