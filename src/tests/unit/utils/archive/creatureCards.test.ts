import { expect, it } from "vitest";
import type { Creature, TokenItem } from "@/types/archive";
import { creatureText } from "@/utils/archive/creatureText";
import { buildEntries, LIBRARY_LINK_KEY, sameNameHalves } from "@/utils/archive/entries";

const token = (id: string, name: string) =>
  ({ id, name, imageAssetId: null, campaignId: null, variantAssetIds: [] }) as unknown as TokenItem;
const creature = (id: string, name: string, tokenId?: string) =>
  ({
    id,
    name,
    imageAssetId: null,
    campaignId: null,
    data: tokenId ? { [LIBRARY_LINK_KEY]: tokenId } : {},
  }) as unknown as Creature;

it("só oferece juntar a ficha com um token sem ficha do mesmo nome", () => {
  const entries = buildEntries(
    [token("t1", "Zumbi"), token("t2", "zumbi"), token("t3", "Guarda")],
    [creature("c1", "Zumbi", "t1")],
  );
  const sheet = entries.find((entry) => entry.creature)!;
  expect(sameNameHalves(entries, sheet).map((entry) => entry.token?.id)).toEqual(["t2"]);
  const guard = entries.find((entry) => entry.name === "Guarda")!;
  expect(sameNameHalves(entries, guard)).toEqual([]);
});

it("o texto copiado traz só o que a criatura tem", () => {
  const text = creatureText("Zumbi", { vd: 40, pv: 30 });
  expect(text).toContain("VD 40");
  expect(text).toContain("PV 30");
  expect(text).not.toContain("Defesa");
});
