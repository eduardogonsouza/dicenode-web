import { useMemo } from "react";
import { useCampaignBestiary } from "@/hooks/campaigns/bestiary/queries";
import { useMembers } from "@/hooks/campaigns/queries";
import { useCampaignCharacters, useOrdemCatalog } from "@/hooks/characters/queries";
import { linkedTokenId } from "@/utils/archive/entries";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { maxVitals } from "@/utils/characters/sheet";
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
): SheetEntry {
  const { data } = normalizeCharacter(record.data);
  const max = maxVitals(data, catalog);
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
    pe: { current: data.vitals.pe, max: max?.pe ?? null },
  };
}

export function useDrawerSource(campaignId: string | null, account: AccountLibrary): DrawerSource {
  const characters = useCampaignCharacters(campaignId);
  const bestiary = useCampaignBestiary(campaignId);
  const members = useMembers(campaignId ?? "");
  const { catalog } = useOrdemCatalog(campaignId);

  return useMemo(() => {
    const images = new Map(
      account.entries.filter(({ kind }) => kind === "token").map(({ id, image }) => [id, image]),
    );
    return {
      sheets: (characters.data ?? []).map((record) =>
        sheetEntryOf(record, catalog, members.data ?? [], images),
      ),
      creatures: (bestiary.data?.creatures ?? []).flatMap((creature) => {
        const tokenId = linkedTokenId(creature);
        const id = tokenId ? accountId(tokenId) : null;
        return id && images.has(id)
          ? [{ id, name: creature.name, image: images.get(id) ?? null, data: creature.data }]
          : [];
      }),
    };
  }, [account.entries, characters.data, bestiary.data, members.data, catalog]);
}
