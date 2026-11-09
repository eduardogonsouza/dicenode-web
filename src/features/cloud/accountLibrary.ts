import { useMemo } from "react";
import { linkedTokenId } from "@/features/archive/entries";
import {
  useAssetUrls,
  useCreatures,
  useObjectItems,
  useTokenItems,
} from "@/features/archive/queries";
import { objectLibraryItem, tokenLibraryItem } from "@/features/tabletop/model/schema";
import type { AccountLibrary, AccountLibraryEntry } from "@/types/editor";
import { imageOfAsset } from "./assets";

export const ACCOUNT_PREFIX = "account:";

const accountId = (id: string) => `${ACCOUNT_PREFIX}${id}`;
const upstreamId = (id: string) => id.slice(ACCOUNT_PREFIX.length);
const imageOf = (assetId: string | null) => (assetId ? imageOfAsset(assetId) : null);

export function useAccountLibrary(): AccountLibrary {
  const tokens = useTokenItems();
  const objects = useObjectItems();
  const creatures = useCreatures();
  const urls = useAssetUrls([
    ...(tokens.data ?? []).map((item) => item.imageAssetId),
    ...(objects.data ?? []).map((item) => item.imageAssetId),
  ]);

  return useMemo(() => {
    const tokenItems = tokens.data ?? [];
    const objectItems = objects.data ?? [];
    const creatureByToken = new Map(
      (creatures.data ?? []).flatMap((creature) => {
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
      })),
      ...objectItems.map((item) => ({
        id: accountId(item.id),
        kind: "object" as const,
        name: item.name,
        image: signed(item.imageAssetId),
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
  }, [tokens.data, objects.data, creatures.data, urls]);
}
