import { describe, expect, it } from "vitest";
import type { UserProfile } from "@/types/profile";
import { availabilityRows, visibleTo } from "@/utils/profile/display";

describe("availabilityRows", () => {
  it("keeps only turns with a marked day, in order", () => {
    const rows = availabilityRows(["sab-noite", "dom-tarde", "sex-noite"]);
    expect(rows.map((row) => row.turn)).toEqual(["tarde", "noite"]);
    expect(rows[1]?.days).toEqual([false, false, false, false, false, true, true]);
  });
});

describe("visibleTo", () => {
  const base: UserProfile = {
    userId: "u",
    displayName: "Jô",
    relation: "self",
    avatarUrl: null,
    coverUrl: null,
    bio: "Oi",
    limits: { lines: ["Aranhas"], veils: [] },
    discord: "jo",
    editable: {
      avatarAssetId: null,
      coverAssetId: null,
      showcaseCharacterIds: [],
      visibility: {
        about: "members",
        play: "members",
        discord: "masters",
        stats: "members",
        campaigns: "members",
        showcase: "members",
      },
    },
  };
  it("shows limits and master-only fields to a master, hides them from a member", () => {
    expect(visibleTo(base, "master")).toMatchObject({
      limits: { lines: ["Aranhas"] },
      discord: "jo",
      relation: "master",
    });
    const member = visibleTo(base, "member");
    expect(member.limits).toBeUndefined();
    expect(member.discord).toBeUndefined();
    expect(member.bio).toBe("Oi");
    expect(member.editable).toBeUndefined();
  });
});
