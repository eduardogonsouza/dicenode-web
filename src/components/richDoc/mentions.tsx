import { useAssetScope } from "@/hooks/archive/assetScope";
import { useCreatures } from "@/hooks/archive/queries";
import { useCampaignBestiary } from "@/hooks/campaigns/bestiary/queries";
import { useCharacters } from "@/hooks/characters/queries";
import type { Creature } from "@/types/archive";
import { linkedTokenId, ORPHAN_PREFIX } from "@/utils/archive/entries";
import { useSession } from "@/utils/session/store";

export type MentionTarget = { kind: "agent" | "creature"; id: string; name: string; to: string };

const creatureTarget = (creature: Creature, to: string): MentionTarget => ({
  kind: "creature",
  id: creature.id,
  name: creature.name,
  to,
});

const archivePath = (creature: Creature) =>
  `/arquivo/${linkedTokenId(creature) ?? `${ORPHAN_PREFIX}${creature.id}`}`;

export function useMentionTargets(): MentionTarget[] {
  const signedIn = useSession() !== null;
  const campaignId = useAssetScope();
  const characters = useCharacters(signedIn).data ?? [];
  const creatures = useCreatures(signedIn).data ?? [];
  const bestiary = useCampaignBestiary(campaignId, signedIn).data?.creatures ?? [];
  const unique = new Map([
    ...bestiary.map(
      (creature) => [creature.id, creatureTarget(creature, `/campanhas/${campaignId}`)] as const,
    ),
    ...creatures.map(
      (creature) => [creature.id, creatureTarget(creature, archivePath(creature))] as const,
    ),
  ]);
  return [
    ...characters.map((character): MentionTarget => ({
      kind: "agent",
      id: character.id,
      name: character.name,
      to: `/fichas/${character.id}`,
    })),
    ...unique.values(),
  ];
}
