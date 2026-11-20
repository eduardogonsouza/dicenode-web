import { useMemo } from "react";
import { linkedTokenId } from "@/utils/archive/entries";
import { useAssetUrls, useCreatures, useObjectItems, useTokenItems } from "@/hooks/archive/queries";
import { useCampaignBestiary } from "@/hooks/campaigns/bestiary/queries";
import { useCampaignCharacters, useCharacters } from "@/hooks/characters/queries";
import { tokenAssetOf } from "@/utils/characters/schema";
import { objectLibraryItem, tokenLibraryItem } from "@/utils/tabletop/model/schema";
import { tokenInitFromCreature } from "@/utils/tabletop/model/creatureToken";
import { linkSheet } from "@/utils/tabletop/model/linkedVitals";
import type { AccountLibrary, AccountLibraryEntry } from "@/types/editor";
import { imageOfAsset, tokenVariantImages } from "./assets";
import { tokenVariantIds } from "@/utils/tabletop/model/tokenVariants";

const ACCOUNT_PREFIX = "account:";

export const accountId = (id: string) => `${ACCOUNT_PREFIX}${id}`;
const upstreamId = (id: string) => id.slice(ACCOUNT_PREFIX.length);
const imageOf = (assetId: string | null) => (assetId ? imageOfAsset(assetId) : null);

export const accountTokenItem = (
  item: { id: string },
  creatureId: string | undefined,
  imageDataUrl: string | null,
  variants: string[] = [],
) =>
  tokenLibraryItem.parse({
    ...item,
    id: accountId(item.id),
    creatureId,
    imageDataUrl,
    variants,
  });

const onlyInCampaign = <T extends { campaignId: string | null }>(items: T[] | undefined) =>
  (items ?? []).filter((item) => item.campaignId !== null);

export function useAccountLibrary(
  enabled = true,
  campaignId: string | null = null,
): AccountLibrary {
  const tokens = useTokenItems(enabled);
  const objects = useObjectItems(enabled);
  const creatures = useCreatures(enabled);
  const ownCharacters = useCharacters(enabled);
  const campaignCharacters = useCampaignCharacters(enabled ? campaignId : null);
  const campaign = useCampaignBestiary(campaignId, enabled);
  const { campaignTokens, campaignObjects } = useMemo(
    () => ({
      campaignTokens: onlyInCampaign(campaign.data?.tokens),
      campaignObjects: onlyInCampaign(campaign.data?.objects),
    }),
    [campaign.data],
  );
  const characters = useMemo(() => {
    const own = ownCharacters.data ?? [];
    const ownIds = new Set(own.map((character) => character.id));
    return [...own, ...(campaignCharacters.data ?? []).filter(({ id }) => !ownIds.has(id))];
  }, [ownCharacters.data, campaignCharacters.data]);
  const urls = useAssetUrls([
    ...(tokens.data ?? []).map((item) => item.imageAssetId),
    ...(objects.data ?? []).map((item) => item.imageAssetId),
    ...characters.map(tokenAssetOf),
    ...campaignTokens.map((item) => item.imageAssetId),
    ...campaignObjects.map((item) => item.imageAssetId),
  ]);

  return useMemo(() => {
    const tokenItems = [
      ...(tokens.data ?? []).map((item) => ({ ...item, source: "Bestiário" })),
      ...campaignTokens.map((item) => ({ ...item, source: "Campanha" })),
      ...characters.map((character) => ({
        id: character.id,
        name: character.name,
        imageAssetId: tokenAssetOf(character),
        variantAssetIds: [],
        source: "Agente",
      })),
    ];
    const objectItems = [
      ...(objects.data ?? []).map((item) => ({ ...item, source: "Bestiário" })),
      ...campaignObjects.map((item) => ({ ...item, source: "Campanha" })),
    ];
    const allCreatures = [...(creatures.data ?? []), ...(campaign.data?.creatures ?? [])];
    const creatureById = new Map(allCreatures.map((creature) => [creature.id, creature]));
    const creatureByToken = new Map(
      allCreatures.flatMap((creature) => {
        const tokenId = linkedTokenId(creature);
        return tokenId ? [[tokenId, creature.id] as const] : [];
      }),
    );
    const characterPoses = new Map(characters.map(({ id, data }) => [id, tokenVariantIds(data)]));
    const campaignSheetOwners = new Map(
      (campaignCharacters.data ?? []).map(({ id, ownerId }) => [id, ownerId]),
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
      campaignId,
      creatures: creatureById,
      poseAssetIds: (token) =>
        token.characterId
          ? (characterPoses.get(token.characterId) ?? [])
          : tokenVariantIds(token.creatureId && creatureById.get(token.creatureId)?.data),
      tokenInit(item) {
        const creature = item.creatureId ? creatureById.get(item.creatureId) : undefined;
        if (creature) {
          return tokenInitFromCreature(creature);
        }
        const characterId = upstreamId(item.id);
        return item.id.startsWith(ACCOUNT_PREFIX) && campaignSheetOwners.has(characterId)
          ? linkSheet(characterId, campaignSheetOwners.get(characterId))
          : {};
      },
      async materialize(kind, id) {
        if (kind === "token") {
          const item = tokenItems.find((entry) => entry.id === upstreamId(id));
          if (!item) return null;
          const creatureId = creatureByToken.get(item.id);
          const saved =
            characterPoses.get(item.id) ??
            tokenVariantIds(creatureId && creatureById.get(creatureId)?.data);
          const legacy = item.variantAssetIds ?? [];
          const ids = [...new Set([item.imageAssetId, ...legacy])].filter(
            (id): id is string => id !== null,
          );
          const variants = saved.length
            ? await tokenVariantImages(saved, campaignId)
            : (await Promise.all(ids.map((id) => imageOfAsset(id, campaignId)))).filter(
                (image): image is string => image !== null,
              );
          return accountTokenItem(item, creatureId, variants[0] ?? null, variants);
        }
        const item = objectItems.find((entry) => entry.id === upstreamId(id));
        return item
          ? objectLibraryItem.parse({ ...item, id, imageDataUrl: await imageOf(item.imageAssetId) })
          : null;
      },
    };
  }, [
    campaignId,
    tokens.data,
    objects.data,
    creatures.data,
    characters,
    campaignCharacters.data,
    campaign.data,
    campaignTokens,
    campaignObjects,
    urls,
  ]);
}
