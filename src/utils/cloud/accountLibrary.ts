import { useMemo } from "react";
import type { Creature } from "@/types/archive";
import { linkedTokenId, readNumber } from "@/utils/archive/entries";
import { useAssetUrls, useCreatures, useObjectItems, useTokenItems } from "@/hooks/archive/queries";
import { useCampaignBestiary } from "@/hooks/campaigns/bestiary/queries";
import { useCampaignCharacters, useCharacters } from "@/hooks/characters/queries";
import { tokenAssetOf } from "@/utils/characters/schema";
import { objectLibraryItem, tokenLibraryItem, assetImageId } from "@/utils/tabletop/model/schema";
import { tokenInitFromCreature } from "@/utils/tabletop/model/creatureToken";
import { linkSheet } from "@/utils/tabletop/model/linkedVitals";
import type { AccountLibrary, AccountLibraryEntry } from "@/types/editor";
import { imageOfAsset } from "@/utils/cloud/assets";
import {
  assetVariant,
  readArchiveVariants,
  type ArchiveVariant,
} from "@/utils/tabletop/model/tokenVariants";
import type { ImageId, Variant } from "@/types/tabletop";

const ACCOUNT_PREFIX = "account:";

export const accountId = (id: string) => `${ACCOUNT_PREFIX}${id}`;
const upstreamId = (id: string) => id.slice(ACCOUNT_PREFIX.length);
const imageOf = (assetId: string | null) => (assetId ? imageOfAsset(assetId) : null);

export const accountTokenItem = (
  item: { id: string },
  source: { creatureId?: string; characterId?: string },
  variants: Variant[] = [],
) =>
  tokenLibraryItem.parse({
    ...item,
    id: accountId(item.id),
    ...source,
    variants,
    defaultVariantId: variants[0]?.id ?? null,
  });

async function loadVariants(variants: readonly ArchiveVariant[], campaignId: string | null) {
  const images: Record<ImageId, string> = {};
  const loaded: Variant[] = [];
  for (const variant of variants) {
    const image = await imageOfAsset(variant.assetId, campaignId).catch(() => null);
    if (image) {
      const imageId = assetImageId(variant.assetId);
      images[imageId] = image;
      loaded.push({ id: variant.id, imageId, framing: variant.framing });
    }
  }
  return { images, loaded };
}

function creatureFacts(creature: Creature | undefined) {
  const vd = creature ? readNumber(creature.data, "vd") : null;
  const pv = creature ? readNumber(creature.data, "pv") : null;
  return [vd !== null && `VD ${vd}`, pv !== null && `${pv} PV`].filter(Boolean).join(" · ");
}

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
  const ready = !tokens.isLoading && !creatures.isLoading && !campaign.isLoading;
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
    const characterById = new Map(characters.map((character) => [character.id, character]));
    const tokenByCreature = new Map(
      [...creatureByToken].map(([tokenId, creatureId]) => [
        creatureId,
        tokenItems.find((entry) => entry.id === tokenId),
      ]),
    );
    const sourceVariants = (source: { creatureId?: string; characterId?: string }) => {
      if (source.characterId) {
        const character = characterById.get(source.characterId);
        if (!character) return null;
        const saved = readArchiveVariants(character.data);
        const base = tokenAssetOf(character);
        return saved.length ? saved : base ? [assetVariant(base)] : [];
      }
      if (source.creatureId) {
        const creature = creatureById.get(source.creatureId);
        if (!creature) return null;
        const saved = readArchiveVariants(creature.data);
        const linked = tokenByCreature.get(source.creatureId);
        const legacy = linked
          ? [...new Set([linked.imageAssetId, ...(linked.variantAssetIds ?? [])])].filter(
              (id): id is string => id !== null,
            )
          : [];
        return saved.length ? saved : legacy.map(assetVariant);
      }
      return null;
    };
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
        source: creatureFacts(creatureById.get(creatureByToken.get(item.id) ?? "")) || item.source,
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
      ready,
      campaignId,
      creatures: creatureById,
      sourceVariants,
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
          const source =
            item.source === "Agente"
              ? { characterId: item.id }
              : { creatureId: creatureByToken.get(item.id) };
          const fromSource = sourceVariants(source) ?? [];
          const variants = fromSource.length
            ? fromSource
            : [...new Set([item.imageAssetId, ...(item.variantAssetIds ?? [])])]
                .filter((assetId): assetId is string => assetId !== null)
                .map(assetVariant);
          const { images, loaded } = await loadVariants(variants, campaignId);
          return { item: accountTokenItem(item, source, loaded), images };
        }
        const item = objectItems.find((entry) => entry.id === upstreamId(id));
        return item
          ? {
              item: objectLibraryItem.parse({
                ...item,
                id,
                imageDataUrl: await imageOf(item.imageAssetId),
              }),
              images: {},
            }
          : null;
      },
    };
  }, [
    campaignId,
    ready,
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
