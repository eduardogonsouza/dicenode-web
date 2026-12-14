import { describe, expect, it } from "vitest";
import type { TabletopVersion } from "@/types/cloud";
import { versionDays } from "@/utils/cloud/versions";

const version = (id: string, savedAt: string): TabletopVersion => ({
  id,
  reason: "auto",
  revision: 1,
  sceneNames: [],
  savedAt,
  createdAt: savedAt,
});

describe("versionDays", () => {
  it("groups by the day the tabletop looked like that, newest first", () => {
    const now = new Date(2026, 11, 13, 21, 0);
    const days = versionDays(
      [
        version("antiga", new Date(2026, 11, 10, 20, 0).toISOString()),
        version("trocada", new Date(2026, 11, 12, 23, 50).toISOString()),
        version("hoje-cedo", new Date(2026, 11, 13, 0, 10).toISOString()),
        version("hoje-tarde", new Date(2026, 11, 13, 20, 30).toISOString()),
      ],
      now,
    );
    expect(days.map(({ heading, versions }) => [heading, versions.map(({ id }) => id)])).toEqual([
      ["Hoje", ["hoje-tarde", "hoje-cedo"]],
      ["Ontem", ["trocada"]],
      ["Quinta-feira, 10 de dezembro", ["antiga"]],
    ]);
  });
});
