import type { TabletopVersion, VersionDay } from "@/types/cloud";
import { formatDayHeading } from "@/utils/format";

export class RestoreBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RestoreBlockedError";
  }
}

export function versionDays(versions: readonly TabletopVersion[], now = new Date()): VersionDay[] {
  const newestFirst = [...versions].sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
  const days: VersionDay[] = [];
  for (const version of newestFirst) {
    const heading = formatDayHeading(version.savedAt, now);
    const current = days.at(-1);
    if (current?.heading === heading) {
      current.versions.push(version);
    } else {
      days.push({ heading, versions: [version] });
    }
  }
  return days;
}
