import { describe, expect, it } from "vitest";
import { normalizeCharacter } from "./normalize";

describe("normalizeCharacter", () => {
  it("opens a sheet written by a newer version as read-only", () => {
    const sheet = normalizeCharacter({ v: 99, identity: { player: "Ana" } });
    expect(sheet.readOnly).toBe(true);
    expect(sheet.data.v).toBe(99);
  });

  it("clamps attributes and NEX and drops skills the system does not know", () => {
    const { data, readOnly } = normalizeCharacter({
      v: 1,
      attributes: { agi: 12, for: "3", int: -4 },
      skills: {
        luta: { trained: 5, other: 2 },
        voar: { trained: 5 },
        artes: { trained: 0, other: 0 },
      },
      progression: { nex: 150 },
    });
    expect(readOnly).toBe(false);
    expect(data.attributes).toEqual({ agi: 10, for: 3, int: 0, pre: 1, vig: 1 });
    expect(data.skills).toEqual({ luta: { trained: 5, other: 2 } });
    expect(data.progression.nex).toBe(99);
  });
});
