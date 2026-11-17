import { describe, expect, it } from "vitest";
import type { ArchiveEntry, Creature } from "@/types/archive";
import { vdBand } from "@/utils/archive/creatureBrowse";

const sheet = {} as Creature;

const entry = (vd: number | null, creature: Creature | null = sheet): ArchiveEntry => ({
  key: "k",
  name: "Vulto",
  token: null,
  creature,
  element: null,
  vd,
  imageAssetId: null,
});

describe("vdBand", () => {
  it("puts each VD in its band, with the limits inside the lower band", () => {
    expect(vdBand(entry(40))).toBe("ate-40");
    expect(vdBand(entry(41))).toBe("41-80");
    expect(vdBand(entry(80))).toBe("41-80");
    expect(vdBand(entry(81))).toBe("81-mais");
  });

  it("tells a sheet without VD apart from a token without sheet", () => {
    expect(vdBand(entry(null))).toBe("sem-vd");
    expect(vdBand(entry(null, null))).toBe("sem-ficha");
  });
});
