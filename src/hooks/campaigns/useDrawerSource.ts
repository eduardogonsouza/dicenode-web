import { useMemo } from "react";
import { useCampaignBestiary } from "@/hooks/campaigns/bestiary/queries";
import { useCampaignResource, useMembers } from "@/hooks/campaigns/queries";
import { useCampaignCharacters, useOrdemCatalog } from "@/hooks/characters/queries";
import { linkedTokenId } from "@/utils/archive/entries";
import { withCampaignResource, type CampaignResource } from "@/utils/campaigns/resource";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { maxVitals } from "@/utils/characters/sheet";
import { effortKey, effortUnit } from "@/utils/characters/spending";
import { accountId } from "@/utils/cloud/accountLibrary";
import type { CampaignMember } from "@/types/campaigns";
import type { AccountLibrary } from "@/types/editor";
import type { CharacterRecord } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import type { DrawerSource, SheetEntry } from "@/utils/tabletop/shell/tokenDrawer";

const MASTER_NAME = "Mestre";
const NO_PLAYER = "Sem jogador";

function sheetEntryOf(
  record: CharacterRecord,
  catalog: OrdemCatalog,
  members: readonly CampaignMember[],
  images: ReadonlyMap<string, string | null>,
  resource: CampaignResource,
): SheetEntry {
  const data = withCampaignResource(normalizeCharacter(record.data).data, resource);
  const max = maxVitals(data, catalog);
  const effort = effortKey(data);
  const owner = members.find(({ userId }) => userId === record.ownerId);
  const master = owner?.role === "master";
  const id = accountId(record.id);
  return {
    id,
    characterId: record.id,
    name: record.name,
    image: images.get(id) ?? null,
    player: master ? MASTER_NAME : record.playerName || owner?.displayName || NO_PLAYER,
    master,
    pv: { current: data.vitals.pv, max: max?.pv ?? null },
    effort: { current: data.vitals[effort], max: max?.[effort] ?? null },
    effortUnit: effortUnit(data),
  };
}

export function useDrawerSource(campaignId: string | null, account: AccountLibrary): DrawerSource {
  const characters = useCampaignCharacters(campaignId);
  const bestiary = useCampaignBestiary(campaignId);
  const members = useMembers(campaignId ?? "");
  const { catalog } = useOrdemCatalog(campaignId);
  const { resource } = useCampaignResource(campaignId);

  return useMemo(() => {
    const images = new Map(
      account.entries.filter(({ kind }) => kind === "token").map(({ id, image }) => [id, image]),
    );
    const inCampaign = bestiary.data?.creatures ?? [];
    const campaignIds = new Set(inCampaign.map((creature) => creature.id));
    const outside = [...account.creatures.values()].filter(({ id }) => !campaignIds.has(id));
    return {
      sheets: (characters.data ?? []).map((record) =>
        sheetEntryOf(record, catalog, members.data ?? [], images, resource),
      ),
      creatures: [...inCampaign, ...outside].flatMap((creature) => {
        const tokenId = linkedTokenId(creature);
        const id = tokenId ? accountId(tokenId) : null;
        return id && images.has(id)
          ? [
              {
                id,
                name: creature.name,
                image: images.get(id) ?? null,
                data: creature.data,
                outside: !campaignIds.has(creature.id),
              },
            ]
          : [];
      }),
    };
  }, [
    account.entries,
    account.creatures,
    characters.data,
    bestiary.data,
    members.data,
    catalog,
    resource,
  ]);
}
