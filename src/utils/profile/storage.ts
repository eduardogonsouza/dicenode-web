import { formatBytes } from "@/utils/forge/files";
import type { StorageUsage } from "@/types/profile";

const NEARLY_FULL = 0.9;

function storageShare({ usedBytes, quotaBytes }: StorageUsage): number {
  return Math.min(1, usedBytes / quotaBytes);
}

export function storageSummary(usage: StorageUsage) {
  const share = storageShare(usage);
  const percent = Math.floor(share * 100);
  return {
    share,
    percent,
    nearlyFull: share >= NEARLY_FULL,
    used: `${formatBytes(usage.usedBytes)} de ${formatBytes(usage.quotaBytes)}`,
    free: `${100 - percent}% livre`,
  };
}
