import { formatBytes } from "@/utils/forge/files";
import type { StorageUsage } from "@/types/profile";

const NEARLY_FULL = 0.9;

export function storageShare({ usedBytes, quotaBytes }: StorageUsage): number {
  return Math.min(1, usedBytes / quotaBytes);
}

export function storageSummary(usage: StorageUsage) {
  const share = storageShare(usage);
  return {
    share,
    nearlyFull: share >= NEARLY_FULL,
    used: `${formatBytes(usage.usedBytes)} de ${formatBytes(usage.quotaBytes)}`,
    free: `${Math.floor((1 - share) * 100)}% livre`,
  };
}
