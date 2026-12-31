import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { deleteCreature, deleteTokenItem } from "@/api/archive";
import { createCampaignEntry } from "@/api/campaignBestiary";
import { archiveKeys } from "@/hooks/archive/queries";
import { useCampaignBestiary } from "@/hooks/campaigns/bestiary/queries";
import { entryPath } from "@/utils/archive/entries";
import { withCampaign } from "@/utils/campaigns/scope";
import { accountTokenItem } from "@/utils/cloud/accountLibrary";
import { nextCreatureName } from "@/utils/tabletop/model/creatureNames";
import { linkTokenToLibraryItem } from "@/utils/tabletop/model/library";
import { tokenLibraryItem } from "@/utils/tabletop/model/schema";
import { DEFAULT_SYSTEM } from "@/utils/systems/systems";
import { startingCreature, startingLife } from "@/utils/tabletop/model/creatureToken";
import type { CampaignBestiary } from "@/types/archive";
import type { EditorStore } from "@/types/editor";
import type { TabletopDocument, TokenEntity } from "@/types/tabletop";

const STARTING_HP = 20;
const MISCLICK_WINDOW_MS = 15_000;

interface NewCreatureTarget {
  campaignId: string;
  tabletopId: string;
  tabletopName: string;
  store: EditorStore;
  system?: string;
}

interface NewCreatureOptions extends NewCreatureTarget {
  knownNames: () => readonly string[];
  onBestiaryChanged: () => void;
  removeCreature?: (creatureId: string, tokenItemId: string) => Promise<void>;
}

interface PlacedCreature {
  tokenId: string;
  creatureId: string;
  tokenItemId: string;
  libraryId: string;
  toastId: string | number;
  placedAt: number;
}

export interface NewCreature {
  keepsSheet: boolean;
  tokenInit: () => Partial<TokenEntity>;
  onTokenPlaced: (tokenId: string, data?: Record<string, unknown>) => void;
  retry: (tokenId: string) => void;
}

const startingToken = (name: string, system: string = DEFAULT_SYSTEM) => ({
  name,
  ...startingLife(system, STARTING_HP),
});

function findToken(document: TabletopDocument, tokenId: string) {
  return document.scenes.flatMap((scene) => scene.tokens).find((token) => token.id === tokenId);
}

const usesCreature = (document: TabletopDocument, creatureId: string) =>
  document.scenes.some((scene) => scene.tokens.some((token) => token.creatureId === creatureId));

const withoutLibraryItem = (document: TabletopDocument, itemId: string): TabletopDocument => ({
  ...document,
  tokenLibrary: document.tokenLibrary.filter((item) => item.id !== itemId),
});

async function removeCampaignCreature(creatureId: string, tokenItemId: string) {
  await deleteCreature(creatureId);
  await deleteTokenItem(tokenItemId);
}

export function createNewCreature({
  campaignId,
  tabletopId,
  tabletopName,
  store,
  knownNames,
  onBestiaryChanged,
  removeCreature = removeCampaignCreature,
  system = DEFAULT_SYSTEM,
}: NewCreatureOptions): NewCreature {
  const pending = new Set<string>();
  const settledNames: string[] = [];
  const written = new Map<string, Record<string, unknown>>();

  const tokenInit = () =>
    startingToken(nextCreatureName([...knownNames(), ...settledNames], pending.size), system);

  const announce = (name: string, path: string) =>
    toast(`${name} foi para o bestiário da campanha.`, {
      action: { label: "Abrir", onClick: () => window.open(path, "_blank", "noopener") },
    });

  const offerRetry = (name: string, tokenId: string) =>
    toast(`${name} não foi para o bestiário da campanha.`, {
      action: { label: "Tentar de novo", onClick: () => create(tokenId) },
      ...(written.has(tokenId) ? { duration: Infinity } : {}),
    });

  function discard(creatureId: string, tokenItemId: string, libraryId: string | null) {
    if (usesCreature(store.getSnapshot().document, creatureId)) {
      return;
    }
    if (libraryId) {
      store.navigate((document) => withoutLibraryItem(document, libraryId));
    }
    removeCreature(creatureId, tokenItemId)
      .then(onBestiaryChanged)
      .catch(() => undefined);
  }

  function discardOnMisclick(placed: PlacedCreature) {
    const stop = () => {
      unsubscribe();
      clearTimeout(timer);
    };
    const unsubscribe = store.subscribe(() => {
      if (findToken(store.getSnapshot().document, placed.tokenId)) {
        return;
      }
      stop();
      toast.dismiss(placed.toastId);
      discard(placed.creatureId, placed.tokenItemId, placed.libraryId);
    });
    const timer = setTimeout(
      stop,
      Math.max(0, MISCLICK_WINDOW_MS - (Date.now() - placed.placedAt)),
    );
  }

  async function send(tokenId: string, name: string, placedAt: number) {
    const placed = findToken(store.getSnapshot().document, tokenId);
    const startingHp = placed?.bars?.[0]?.max ?? STARTING_HP;
    const copy = await createCampaignEntry(campaignId, "creatures", {
      name,
      data: {
        ...startingCreature(system, startingHp),
        ...written.get(tokenId),
        origin: { tabletopId, tabletopName },
      },
    });
    if (!copy.creature || !copy.token) {
      throw new Error("missing creature");
    }
    const item = accountTokenItem(copy.token, { creatureId: copy.creature.id });
    if (!findToken(store.getSnapshot().document, tokenId)) {
      discard(copy.creature.id, copy.token.id, null);
      return;
    }
    store.navigate((document) => linkTokenToLibraryItem(document, tokenId, item));
    onBestiaryChanged();
    const toastId = announce(name, withCampaign(entryPath(copy.token.id), campaignId));
    discardOnMisclick({
      tokenId,
      creatureId: copy.creature.id,
      tokenItemId: copy.token.id,
      libraryId: item.id,
      toastId,
      placedAt,
    });
  }

  function create(tokenId: string) {
    const token = findToken(store.getSnapshot().document, tokenId);
    if (!token || token.creatureId || pending.has(tokenId)) {
      return;
    }
    pending.add(tokenId);
    send(tokenId, token.name, Date.now())
      .catch(() => offerRetry(token.name, tokenId))
      .finally(() => {
        pending.delete(tokenId);
        settledNames.push(token.name);
      });
  }

  const onTokenPlaced = (tokenId: string, data?: Record<string, unknown>) => {
    if (data) {
      written.set(tokenId, data);
    }
    create(tokenId);
  };

  return { keepsSheet: true, tokenInit, onTokenPlaced, retry: create };
}

export function createGuestCreature(store: EditorStore): NewCreature {
  const tokenInit = () =>
    startingToken(
      nextCreatureName(
        store.getSnapshot().document.tokenLibrary.map((item) => item.name),
        0,
      ),
    );

  const onTokenPlaced = (tokenId: string) => {
    const token = findToken(store.getSnapshot().document, tokenId);
    if (!token || token.libraryId) {
      return;
    }
    const item = tokenLibraryItem.parse({
      name: token.name,
      color: token.color,
      createdOnTable: true,
    });
    store.navigate((document) => linkTokenToLibraryItem(document, tokenId, item));
  };

  return { keepsSheet: false, tokenInit, onTokenPlaced, retry: onTokenPlaced };
}

export function useNewCreature({
  campaignId,
  tabletopId,
  tabletopName,
  store,
  system,
  guest,
}: Omit<NewCreatureTarget, "campaignId" | "tabletopId"> & {
  campaignId: string | null;
  tabletopId: string | null;
  guest: boolean;
}): NewCreature | null {
  const client = useQueryClient();
  useCampaignBestiary(campaignId);
  return useMemo(() => {
    if (guest) {
      return createGuestCreature(store);
    }
    if (!campaignId || !tabletopId) {
      return null;
    }
    const key = archiveKeys.campaign(campaignId);
    return createNewCreature({
      campaignId,
      tabletopId,
      tabletopName,
      store,
      system,
      knownNames: () =>
        client.getQueryData<CampaignBestiary>(key)?.creatures.map((creature) => creature.name) ??
        [],
      onBestiaryChanged: () => void client.invalidateQueries({ queryKey: key }),
    });
  }, [guest, campaignId, tabletopId, tabletopName, store, system, client]);
}
