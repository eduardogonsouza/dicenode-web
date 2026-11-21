import { readResourceMode } from "@/utils/archive/creatureData";
import { readNumber } from "@/utils/archive/entries";
import { buildCharacterData, emptyWizardDraft } from "@/utils/characters/draft";
import { EMPTY_CATALOG } from "@/utils/ordem/catalog";
import type { Creature } from "@/types/archive";
import type { CharacterDraft, CharacterVitals } from "@/types/character";

function creatureVitals({ data }: Creature): CharacterVitals {
  const read = (key: string) => Math.max(0, readNumber(data, key) ?? 0);
  return { pv: read("pv"), pe: read("pe"), san: read("san"), pd: read("pd") };
}

export function characterFromCreature(creature: Creature, campaignId: string): CharacterDraft {
  const vitals = creatureVitals(creature);
  const base = buildCharacterData(
    { ...emptyWizardDraft(), name: creature.name, imageAssetId: creature.imageAssetId },
    EMPTY_CATALOG,
  );

  return {
    name: creature.name,
    campaignId,
    playerName: null,
    system: "ordem-paranormal",
    imageAssetId: creature.imageAssetId,
    data: {
      ...base,
      vitals,
      vitalBonus: vitals,
      resource: readResourceMode(creature.data),
    },
  };
}
