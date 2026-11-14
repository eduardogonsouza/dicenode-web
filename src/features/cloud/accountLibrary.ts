import { useMemo } from "react";
import { linkedTokenId } from "@/features/archive/entries";
import {
  useAssetUrls,
  useCreatures,
  useObjectItems,
  useTokenItems,
} from "@/features/archive/queries";
import { useCampaignBestiary } from "@/features/campaigns/bestiary/queries";
import { useCharacters } from "@/features/characters/queries";
import { tokenAssetOf } from "@/features/characters/schema";
import { objectLibraryItem, tokenLibraryItem } from "@/features/tabletop/model/schema";
import type { AccountLibrary, AccountLibraryEntry } from "@/types/editor";
import { imageOfAsset } from "./assets";

export const ACCOUNT_PREFIX = "account:";

const accountId = (id: string) => `${ACCOUNT_PREFIX}${id}`;
const upstreamId = (id: string) => id.slice(ACCOUNT_PREFIX.length);
const imageOf = (assetId: string | null) => (assetId ? imageOfAsset(assetId) : null);

const onlyInCampaign = <T extends { campaignId: string | null }>(items: T[] | undefined) =>
  (items ?? []).filter((item) => item.campaignId !== null);

export function useAccountLibrary(
  enabled = true,
  campaignId: string | null = null,
): AccountLibrary {
  const tokens = useTokenItems(enabled);
  const objects = useObjectItems(enabled);
  const creatures = useCreatures(enabled);
  const characters = useCharacters(enabled);
  const campaign = useCampaignBestiary(campaignId, enabled);
  const { campaignTokens, campaignObjects } = useMemo(
    () => ({
      campaignTokens: onlyInCampaign(campaign.data?.tokens),
      campaignObjects: onlyInCampaign(campaign.data?.objects),
    }),
    [campaign.data],
  );
  const urls = useAssetUrls([
    ...(tokens.data ?? []).map((item) => item.imageAssetId),
    ...(objects.data ?? []).map((item) => item.imageAssetId),
    ...(characters.data ?? []).map(tokenAssetOf),
    ...campaignTokens.map((item) => item.imageAssetId),
    ...campaignObjects.map((item) => item.imageAssetId),
  ]);

  return useMemo(() => {
    const tokenItems = [
      ...(tokens.data ?? []).map((item) => ({ ...item, source: "Bestiário" })),
      ...campaignTokens.map((item) => ({ ...item, source: "Campanha" })),
      ...(characters.data ?? []).map((character) => ({
        id: character.id,
        name: character.name,
        imageAssetId: tokenAssetOf(character),
        source: "Agente",
      })),
    ];
    const objectItems = [
      ...(objects.data ?? []).map((item) => ({ ...item, source: "Bestiário" })),
      ...campaignObjects.map((item) => ({ ...item, source: "Campanha" })),
    ];
    const creatureByToken = new Map(
      [...(creatures.data ?? []), ...(campaign.data?.creatures ?? [])].flatMap((creature) => {
        const tokenId = linkedTokenId(creature);
        return tokenId ? [[tokenId, creature.id] as const] : [];
      }),
    );
    const signed = (assetId: string | null) => (assetId ? (urls.get(assetId) ?? null) : null);
    const entries: AccountLibraryEntry[] = [
      ...tokenItems.map((item) => ({
        id: accountId(item.id),
        kind: "token" as const,
        name: item.name,
        image: signed(item.imageAssetId),
        source: item.source,
      })),
      ...objectItems.map((item) => ({
        id: accountId(item.id),
        kind: "object" as const,
        name: item.name,
        image: signed(item.imageAssetId),
        source: item.source,
      })),
    ];

    return {
      entries,
      async materialize(kind, id) {
        if (kind === "token") {
          const item = tokenItems.find((entry) => entry.id === upstreamId(id));
          return item
            ? tokenLibraryItem.parse({
                ...item,
                id,
                creatureId: creatureByToken.get(item.id),
                imageDataUrl: await imageOf(item.imageAssetId),
                variants: [],
              })
            : null;
        }
        const item = objectItems.find((entry) => entry.id === upstreamId(id));
        return item
          ? objectLibraryItem.parse({ ...item, id, imageDataUrl: await imageOf(item.imageAssetId) })
          : null;
      },
    };
  }, [
    tokens.data,
    objects.data,
    creatures.data,
    characters.data,
    campaign.data,
    campaignTokens,
    campaignObjects,
    urls,
  ]);
}
