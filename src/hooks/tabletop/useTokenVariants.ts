import { useCallback, useEffect, useMemo, useState } from "react";
import {
  resolveTokenImage,
  mirrorSource,
  type VariantSource,
  readArchiveVariants,
  writeArchiveVariants,
  type ArchiveVariant,
  addVariant,
  chooseVariant,
  frameVariant,
  removeVariant,
  reorderVariants,
  replaceVariantImage,
} from "@/utils/tabletop/model/tokenVariants";
import type {
  Framing,
  ImageId,
  TabletopDocument,
  TokenEntity,
  TokenLibraryItem,
} from "@/types/tabletop";
import { imageOfAsset, assetIdFor } from "@/utils/cloud/assets";
import { assetImageId, shaImageId, DEFAULT_FRAMING } from "@/utils/tabletop/model/schema";
import type { AccountLibrary, EditorStore } from "@/types/editor";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getCreature, updateCreature } from "@/api/archive";
import { getCharacter, saveCharacterData } from "@/api/characters";
import { describeError } from "@/api/describeError";
import { archiveKeys } from "@/hooks/archive/queries";
import { characterKeys } from "@/hooks/characters/queries";
import { readSystemSheet } from "@/utils/systems/sheets";
import { isOrdem } from "@/utils/systems/systems";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { createId } from "@/utils/id";
import { readImageFile, TOKEN_IMAGE_SIZE } from "@/utils/tabletop/editor/imageFiles";
import { MAX_TOKEN_VARIANTS } from "@/utils/tabletop/model/limits";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";

export interface TokenImage {
  href: string;
  framing: Framing;
}

const SWEEP_MS = 1_000;
const registry = new Map<string, { url: string; refs: number }>();
let sweepTimer: ReturnType<typeof setTimeout> | undefined;

function toBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(",");
  const type = /^data:([^;,]+)/.exec(dataUrl)?.[1] ?? "image/png";
  const binary = atob(dataUrl.slice(comma + 1));
  return new Blob([Uint8Array.from(binary, (char) => char.charCodeAt(0))], { type });
}

function urlOf(dataUrl: string): string {
  let entry = registry.get(dataUrl);
  if (!entry) {
    entry = { url: URL.createObjectURL(toBlob(dataUrl)), refs: 0 };
    registry.set(dataUrl, entry);
  }
  return entry.url;
}

function scheduleSweep() {
  clearTimeout(sweepTimer);
  sweepTimer = setTimeout(() => {
    for (const [dataUrl, entry] of registry) {
      if (entry.refs === 0) {
        URL.revokeObjectURL(entry.url);
        registry.delete(dataUrl);
      }
    }
  }, SWEEP_MS);
}

export function useImageUrls(
  images: Readonly<Record<ImageId, string>>,
): (id: ImageId | null) => string | null {
  useEffect(() => {
    const sources = Object.values(images);
    for (const source of sources) {
      urlOf(source);
      registry.get(source)!.refs += 1;
    }
    return () => {
      for (const source of sources) {
        const entry = registry.get(source);
        if (entry) {
          entry.refs -= 1;
        }
      }
      scheduleSweep();
    };
  }, [images]);
  return useCallback(
    (id) => {
      const source = id ? images[id] : undefined;
      return source ? urlOf(source) : null;
    },
    [images],
  );
}

export function tokenImageMap(
  tokens: readonly TokenEntity[],
  doc: Pick<TabletopDocument, "tokenLibrary">,
  hrefOf: (id: ImageId) => string | null,
): ReadonlyMap<string, TokenImage> {
  const map = new Map<string, TokenImage>();
  for (const token of tokens) {
    const resolved = resolveTokenImage(doc, token);
    const href = resolved && hrefOf(resolved.imageId);
    if (resolved && href) {
      map.set(token.id, { href, framing: resolved.framing });
    }
  }
  return map;
}

export function useTokenImages(
  tokens: readonly TokenEntity[],
  tokenLibrary: TabletopDocument["tokenLibrary"],
  images: Readonly<Record<ImageId, string>>,
): ReadonlyMap<string, TokenImage> {
  const hrefOf = useImageUrls(images);
  return useMemo(
    () => tokenImageMap(tokens, { tokenLibrary }, hrefOf),
    [tokens, tokenLibrary, hrefOf],
  );
}

function sourcesOf(doc: TabletopDocument): VariantSource[] {
  const seen = new Set<string>();
  return doc.tokenLibrary.flatMap((item) => {
    const source: VariantSource | null = item.characterId
      ? { characterId: item.characterId }
      : item.creatureId
        ? { creatureId: item.creatureId }
        : null;
    const key = source && (source.characterId ?? source.creatureId);
    if (!source || !key || seen.has(key)) {
      return [];
    }
    seen.add(key);
    return [source];
  });
}

export function useArchiveMirror(store: EditorStore, account: AccountLibrary | undefined) {
  useEffect(() => {
    const sourceVariants = account?.sourceVariants;
    if (!sourceVariants) {
      return;
    }
    let cancelled = false;
    for (const source of sourcesOf(store.getSnapshot().document)) {
      const variants = sourceVariants(source);
      if (!variants) {
        continue;
      }
      const known = store.getSnapshot().document.images;
      const missing = variants.filter((entry) => !known[assetImageId(entry.assetId)]);
      void Promise.all(
        missing.map(async (entry) => {
          const image = await imageOfAsset(entry.assetId, account.campaignId).catch(() => null);
          return image ? ([assetImageId(entry.assetId), image] as const) : null;
        }),
      ).then((loaded) => {
        if (cancelled || loaded.some((entry) => entry === null)) {
          return;
        }
        const images: Record<ImageId, string> = Object.fromEntries(
          loaded.filter((entry) => entry !== null),
        );
        const current = store.getSnapshot().document;
        const next = mirrorSource(current, source, variants, images);
        if (next) {
          store.receive(next);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [store, account]);
}

const OFFLINE = "Sem conexão: as variantes desta criatura só mudam com internet.";
const CHANGED = "As variantes mudaram em outro lugar. Tente de novo.";

interface SourceVariantsOptions {
  token: TokenEntity;
  item: TokenLibraryItem | undefined;
  sceneId: string;
  edit: EditDocument;
  account: AccountLibrary | undefined;
  cloud: boolean;
}

export function useSourceVariants({
  token,
  item,
  sceneId,
  edit,
  account,
  cloud,
}: SourceVariantsOptions) {
  const client = useQueryClient();
  const [pending, setPending] = useState(false);
  const source = item?.characterId
    ? { characterId: item.characterId }
    : item?.creatureId
      ? { creatureId: item.creatureId }
      : null;
  const archived = cloud && source ? (account?.sourceVariants?.(source) ?? null) : null;
  const linked = archived !== null;
  const variants = item?.variants ?? [];
  const changedElsewhere = (data: unknown) => {
    const saved = readArchiveVariants(data);
    return saved.length > 0 && JSON.stringify(saved) !== JSON.stringify(archived);
  };

  async function saveArchive(next: ArchiveVariant[]) {
    if (source?.characterId) {
      const record = await getCharacter(source.characterId);
      const sheet = isOrdem(record.system)
        ? normalizeCharacter(record.data)
        : readSystemSheet(record.system, record.data);
      if (sheet.readOnly) {
        throw new Error("Esta ficha está em uma versão mais recente.");
      }
      if (changedElsewhere(record.data)) {
        await client.invalidateQueries({ queryKey: characterKeys.list });
        throw new Error(CHANGED);
      }
      await saveCharacterData(source.characterId, record.revision, {
        ...sheet.data,
        ...writeArchiveVariants(record.data, next),
      });
      void client.invalidateQueries({ queryKey: characterKeys.list });
      return;
    }
    if (source?.creatureId) {
      const scope = account?.campaignId ?? null;
      const creature = await getCreature(source.creatureId);
      const refresh = () => {
        void client.invalidateQueries({ queryKey: archiveKeys.creatures });
        if (scope) void client.invalidateQueries({ queryKey: archiveKeys.campaign(scope) });
      };
      if (changedElsewhere(creature.data)) {
        refresh();
        throw new Error(CHANGED);
      }
      await updateCreature(source.creatureId, {
        data: writeArchiveVariants(creature.data, next),
      });
      refresh();
    }
  }

  async function run(task: () => Promise<void>) {
    if (pending) {
      return;
    }
    if (linked && !navigator.onLine) {
      toast.error(OFFLINE);
      return;
    }
    setPending(true);
    try {
      await task();
    } catch (error) {
      toast.error(describeError(error));
    } finally {
      setPending(false);
    }
  }

  const readFile = async (file: File) => (await readImageFile(file, TOKEN_IMAGE_SIZE)).imageDataUrl;

  return {
    variants,
    linked,
    pending,
    activeId: token.variantId,
    choose(variantId: string) {
      edit((current) => chooseVariant(current, sceneId, [token.id], variantId));
    },
    add(file: File) {
      if (!item || variants.length >= MAX_TOKEN_VARIANTS) {
        return;
      }
      void run(async () => {
        const dataUrl = await readFile(file);
        if (archived) {
          const assetId = await assetIdFor(dataUrl);
          await saveArchive([
            ...archived,
            { id: createId("variant"), assetId, framing: { ...DEFAULT_FRAMING } },
          ]);
          return;
        }
        edit((current) =>
          addVariant(current, item.id, shaImageId(dataUrl), dataUrl, {
            sceneId,
            tokenId: token.id,
          }),
        );
      });
    },
    replace(variantId: string, file: File) {
      if (!item) {
        return;
      }
      void run(async () => {
        const dataUrl = await readFile(file);
        if (archived) {
          const assetId = await assetIdFor(dataUrl);
          await saveArchive(
            archived.map((entry) =>
              entry.id === variantId
                ? { ...entry, assetId, framing: { ...DEFAULT_FRAMING } }
                : entry,
            ),
          );
          return;
        }
        edit((current) =>
          replaceVariantImage(current, item.id, variantId, shaImageId(dataUrl), dataUrl),
        );
      });
    },
    remove(variantId: string) {
      if (!item) {
        return;
      }
      if (archived) {
        void run(() => saveArchive(archived.filter((entry) => entry.id !== variantId)));
        return;
      }
      edit((current) => removeVariant(current, item.id, variantId));
    },
    reorder(orderedIds: string[]) {
      if (!item) {
        return;
      }
      if (archived) {
        const byId = new Map(archived.map((entry) => [entry.id, entry]));
        void run(() => saveArchive(orderedIds.flatMap((id) => byId.get(id) ?? [])));
        return;
      }
      edit((current) => reorderVariants(current, item.id, orderedIds));
    },
    frame(variantId: string, framing: Framing) {
      if (!item) {
        return;
      }
      if (archived) {
        void run(() =>
          saveArchive(
            archived.map((entry) => (entry.id === variantId ? { ...entry, framing } : entry)),
          ),
        );
        return;
      }
      edit((current) => frameVariant(current, item.id, variantId, framing));
    },
  };
}

export type SourceVariantControls = ReturnType<typeof useSourceVariants>;
