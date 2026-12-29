import { z } from "zod";
import { createId } from "@/utils/id";
import { asObject } from "@/utils/schema";
import { MAX_TOKEN_VARIANTS } from "@/utils/tabletop/model/limits";
import {
  DEFAULT_FRAMING,
  framing,
  tokenLibraryItem,
  assetImageId,
  pruneImages,
  type ImageId,
} from "@/utils/tabletop/model/schema";
import { createStructuralCommand } from "@/utils/tabletop/model/commands";
import { findScene } from "@/utils/tabletop/model/document";
import type {
  Framing,
  ReversibleDocumentCommand,
  TabletopDocument,
  TokenEntity,
  TokenLibraryItem,
  Variant,
} from "@/types/tabletop";

export const archiveVariant = z.object({
  id: z.string().trim().min(1).max(80),
  assetId: z.uuid(),
  framing,
});

export type ArchiveVariant = z.output<typeof archiveVariant>;

export const archiveVariantList = z
  .array(z.unknown())
  .catch([])
  .transform((entries) => {
    const seen = new Set<string>();
    return entries
      .flatMap((entry) => {
        const parsed = archiveVariant.safeParse(entry);
        return parsed.success ? [parsed.data] : [];
      })
      .filter((entry) => !seen.has(entry.id) && seen.add(entry.id))
      .slice(0, MAX_TOKEN_VARIANTS);
  });

export const legacyAssetIds = z
  .array(z.unknown())
  .catch([])
  .transform((entries) =>
    [...new Set(entries.filter((entry) => z.uuid().safeParse(entry).success) as string[])].slice(
      0,
      MAX_TOKEN_VARIANTS,
    ),
  );

export const assetVariant = (assetId: string): ArchiveVariant => ({
  id: `variant-${assetId}`,
  assetId,
  framing: { ...DEFAULT_FRAMING },
});

export function readArchiveVariants(data: unknown): ArchiveVariant[] {
  const source = asObject(data) as { tokenVariants?: unknown; tokenVariantAssetIds?: unknown };
  const current = archiveVariantList.parse(source.tokenVariants);
  if (current.length > 0) {
    return current;
  }
  return legacyAssetIds.parse(source.tokenVariantAssetIds).map(assetVariant);
}

export function writeArchiveVariants(
  data: unknown,
  variants: readonly ArchiveVariant[],
): Record<string, unknown> {
  const kept = variants.slice(0, MAX_TOKEN_VARIANTS);
  return {
    ...(asObject(data) as Record<string, unknown>),
    tokenVariants: kept.map((entry) => ({ ...entry, framing: { ...entry.framing } })),
    tokenVariantAssetIds: kept.map((entry) => entry.assetId),
  };
}

export function appendArchiveAsset(
  data: unknown,
  fallbackAssetIds: readonly string[],
  assetId: string,
): Record<string, unknown> | null {
  const current = readArchiveVariants(data);
  const list = current.length
    ? current
    : fallbackAssetIds.map((id) => ({
        id: `variant-${id}`,
        assetId: id,
        framing: { ...DEFAULT_FRAMING },
      }));
  if (list.some((entry) => entry.assetId === assetId) || list.length >= MAX_TOKEN_VARIANTS) {
    return null;
  }
  return writeArchiveVariants(data, [
    ...list,
    { id: createId("variant"), assetId, framing: { ...DEFAULT_FRAMING } },
  ]);
}

export function withPortraitVariant(
  data: Record<string, unknown>,
  oldPortrait: string | null,
  portrait: string,
): Record<string, unknown> {
  const saved = readArchiveVariants(data);
  if (saved.length === 0 || saved.some((entry) => entry.assetId === portrait)) {
    return data;
  }
  if (!saved.some((entry) => entry.assetId === oldPortrait)) {
    return appendArchiveAsset(data, [], portrait) ?? data;
  }
  return writeArchiveVariants(
    data,
    saved.map((entry) =>
      entry.assetId === oldPortrait
        ? { ...entry, assetId: portrait, framing: { ...DEFAULT_FRAMING } }
        : entry,
    ),
  );
}

export function portraitAfter(
  before: readonly ArchiveVariant[],
  after: readonly ArchiveVariant[],
  portrait: string | null,
): string | null {
  if (portrait === null) {
    return before.length === 0 ? (after[0]?.assetId ?? null) : null;
  }
  const held = before.find((entry) => entry.assetId === portrait);
  if (!held || after.some((entry) => entry.assetId === portrait)) {
    return portrait;
  }
  return (after.find((entry) => entry.id === held.id) ?? after[0])?.assetId ?? portrait;
}

type Command = ReversibleDocumentCommand | null;

function findItem(doc: TabletopDocument, itemId: string | null) {
  return itemId === null ? undefined : doc.tokenLibrary.find((item) => item.id === itemId);
}

function withItem(
  doc: TabletopDocument,
  itemId: string,
  update: (item: TokenLibraryItem) => TokenLibraryItem | null,
): TabletopDocument | null {
  const item = findItem(doc, itemId);
  const next = item && update(item);
  if (!item || !next) {
    return null;
  }
  return {
    ...doc,
    tokenLibrary: doc.tokenLibrary.map((entry) => (entry === item ? next : entry)),
  };
}

function retargetTokens(doc: TabletopDocument, itemId: string): TabletopDocument {
  const item = findItem(doc, itemId);
  const known = new Set(item?.variants.map((entry) => entry.id));
  const fallback = item?.defaultVariantId ?? null;
  return {
    ...doc,
    scenes: doc.scenes.map((scene) => {
      const stale = scene.tokens.some(
        (token) =>
          token.libraryId === itemId && token.variantId !== null && !known.has(token.variantId),
      );
      return stale
        ? {
            ...scene,
            tokens: scene.tokens.map((token) =>
              token.libraryId === itemId && token.variantId !== null && !known.has(token.variantId)
                ? { ...token, variantId: fallback }
                : token,
            ),
          }
        : scene;
    }),
  };
}

function commandTo(doc: TabletopDocument, next: TabletopDocument | null): Command {
  return next ? createStructuralCommand(doc, pruneImages(next)) : null;
}

function withImage(doc: TabletopDocument, imageId: ImageId, dataUrl: string): TabletopDocument {
  return doc.images[imageId] === dataUrl
    ? doc
    : { ...doc, images: { ...doc.images, [imageId]: dataUrl } };
}

export function itemImage(
  doc: Pick<TabletopDocument, "images">,
  item: TokenLibraryItem,
): string | null {
  const variant = item.variants.find((entry) => entry.id === item.defaultVariantId);
  return (variant && doc.images[variant.imageId]) ?? null;
}

export function tokenImageData(
  doc: Pick<TabletopDocument, "tokenLibrary" | "images">,
  token: Pick<TokenEntity, "libraryId" | "variantId">,
): string | null {
  const resolved = resolveTokenImage(doc, token);
  return (resolved && doc.images[resolved.imageId]) ?? null;
}

export function resolveTokenImage(
  doc: Pick<TabletopDocument, "tokenLibrary">,
  token: Pick<TokenEntity, "libraryId" | "variantId">,
): { imageId: ImageId; framing: Framing } | null {
  const variant = doc.tokenLibrary
    .find((item) => item.id === token.libraryId)
    ?.variants.find((entry) => entry.id === token.variantId);
  return variant ? { imageId: variant.imageId, framing: variant.framing } : null;
}

export function chooseVariant(
  doc: TabletopDocument,
  sceneId: string,
  tokenIds: string[],
  variantId: string,
): Command {
  const scene = findScene(doc, sceneId);
  const wanted = new Set(tokenIds);
  const accepts = (token: TokenEntity) =>
    wanted.has(token.id) &&
    token.variantId !== variantId &&
    findItem(doc, token.libraryId)?.variants.some((entry) => entry.id === variantId) === true;
  if (!scene?.tokens.some(accepts)) {
    return null;
  }
  return commandTo(doc, {
    ...doc,
    scenes: doc.scenes.map((entry) =>
      entry === scene
        ? {
            ...scene,
            tokens: scene.tokens.map((token) => (accepts(token) ? { ...token, variantId } : token)),
          }
        : entry,
    ),
  });
}

export function addVariant(
  doc: TabletopDocument,
  itemId: string,
  imageId: ImageId,
  dataUrl: string,
  target?: { sceneId: string; tokenId: string },
): Command {
  if (target) {
    const token = findScene(doc, target.sceneId)?.tokens.find(
      (entry) => entry.id === target.tokenId,
    );
    if (token?.libraryId !== itemId) return null;
  }
  const variant: Variant = { id: createId("variant"), imageId, framing: { ...DEFAULT_FRAMING } };
  const next = withItem(doc, itemId, (item) =>
    item.variants.length >= MAX_TOKEN_VARIANTS
      ? null
      : {
          ...item,
          variants: [...item.variants, variant],
          defaultVariantId: item.defaultVariantId ?? variant.id,
        },
  );
  if (!next) return null;
  const updated = withImage(next, imageId, dataUrl);
  return commandTo(
    doc,
    target
      ? patchToken(updated, target.sceneId, target.tokenId, { variantId: variant.id })
      : updated,
  );
}

export function replaceVariantImage(
  doc: TabletopDocument,
  itemId: string,
  variantId: string,
  imageId: ImageId,
  dataUrl: string,
): Command {
  const next = withItem(doc, itemId, (item) =>
    item.variants.some((entry) => entry.id === variantId)
      ? {
          ...item,
          variants: item.variants.map((entry) =>
            entry.id === variantId ? { ...entry, imageId, framing: { ...DEFAULT_FRAMING } } : entry,
          ),
        }
      : null,
  );
  return commandTo(doc, next && withImage(next, imageId, dataUrl));
}

export function removeVariant(doc: TabletopDocument, itemId: string, variantId: string): Command {
  const next = withItem(doc, itemId, (item) => {
    const variants = item.variants.filter((entry) => entry.id !== variantId);
    if (variants.length === item.variants.length) {
      return null;
    }
    const defaultVariantId =
      item.defaultVariantId === variantId ? (variants[0]?.id ?? null) : item.defaultVariantId;
    return { ...item, variants, defaultVariantId };
  });
  return commandTo(doc, next && retargetTokens(next, itemId));
}

export function reorderVariants(
  doc: TabletopDocument,
  itemId: string,
  orderedIds: string[],
): Command {
  const next = withItem(doc, itemId, (item) => {
    const byId = new Map(item.variants.map((entry) => [entry.id, entry]));
    const variants = orderedIds.flatMap((id) => byId.get(id) ?? []);
    const same =
      variants.length === item.variants.length && new Set(orderedIds).size === orderedIds.length;
    const moved = variants.some((entry, index) => entry !== item.variants[index]);
    return same && moved ? { ...item, variants } : null;
  });
  return commandTo(doc, next);
}

export function frameVariant(
  doc: TabletopDocument,
  itemId: string,
  variantId: string,
  framing: Framing,
): Command {
  const next = withItem(doc, itemId, (item) =>
    item.variants.some((entry) => entry.id === variantId)
      ? {
          ...item,
          variants: item.variants.map((entry) =>
            entry.id === variantId ? { ...entry, framing: { ...framing } } : entry,
          ),
        }
      : null,
  );
  return commandTo(doc, next);
}

export function detachFromSource(doc: TabletopDocument, sceneId: string, tokenId: string): Command {
  const scene = findScene(doc, sceneId);
  const token = scene?.tokens.find((entry) => entry.id === tokenId);
  const item = token && findItem(doc, token.libraryId);
  if (!scene || !token || !item) {
    return null;
  }
  const copy: TokenLibraryItem = {
    ...item,
    id: createId("library"),
    creatureId: undefined,
    characterId: undefined,
    createdOnTable: true,
  };
  return commandTo(doc, {
    ...doc,
    tokenLibrary: [...doc.tokenLibrary, copy],
    scenes: doc.scenes.map((entry) =>
      entry === scene
        ? {
            ...scene,
            tokens: scene.tokens.map((listed) =>
              listed === token ? { ...listed, libraryId: copy.id } : listed,
            ),
          }
        : entry,
    ),
  });
}

export function nextVariantId(item: TokenLibraryItem, current: string | null): string | null {
  const index = item.variants.findIndex((entry) => entry.id === current);
  return item.variants[(index + 1) % item.variants.length]?.id ?? null;
}

function patchToken(
  doc: TabletopDocument,
  sceneId: string,
  tokenId: string,
  patch: Partial<TokenEntity>,
): TabletopDocument {
  return {
    ...doc,
    scenes: doc.scenes.map((scene) =>
      scene.id === sceneId
        ? {
            ...scene,
            tokens: scene.tokens.map((token) =>
              token.id === tokenId ? { ...token, ...patch } : token,
            ),
          }
        : scene,
    ),
  };
}

export function setTokenImage(
  doc: TabletopDocument,
  sceneId: string,
  tokenId: string,
  imageId: ImageId,
  dataUrl: string,
): Command {
  const token = findScene(doc, sceneId)?.tokens.find((entry) => entry.id === tokenId);
  if (!token) {
    return null;
  }
  const withData = withImage(doc, imageId, dataUrl);
  const item = findItem(doc, token.libraryId);
  if (!item) {
    const variant: Variant = { id: createId("variant"), imageId, framing: { ...DEFAULT_FRAMING } };
    const created = tokenLibraryItem.parse({
      name: token.name,
      color: token.color,
      frame: token.frame,
      defaultSize: token.size,
      createdOnTable: true,
      variants: [variant],
      defaultVariantId: variant.id,
    });
    return commandTo(
      doc,
      patchToken(
        { ...withData, tokenLibrary: [...withData.tokenLibrary, created] },
        sceneId,
        tokenId,
        {
          libraryId: created.id,
          variantId: variant.id,
        },
      ),
    );
  }
  const existing = item.variants.find((entry) => entry.imageId === imageId);
  if (existing) {
    return commandTo(doc, patchToken(withData, sceneId, tokenId, { variantId: existing.id }));
  }
  if (item.variants.length >= MAX_TOKEN_VARIANTS) {
    return null;
  }
  const variant: Variant = { id: createId("variant"), imageId, framing: { ...DEFAULT_FRAMING } };
  const next = withItem(withData, item.id, (current) => ({
    ...current,
    variants: [...current.variants, variant],
    defaultVariantId: current.defaultVariantId ?? variant.id,
  }));
  return commandTo(doc, next && patchToken(next, sceneId, tokenId, { variantId: variant.id }));
}

export function clearTokenImage(doc: TabletopDocument, sceneId: string, tokenId: string): Command {
  const token = findScene(doc, sceneId)?.tokens.find((entry) => entry.id === tokenId);
  if (!token || token.libraryId === null) {
    return null;
  }
  return commandTo(doc, patchToken(doc, sceneId, tokenId, { libraryId: null, variantId: null }));
}

export interface VariantSource {
  creatureId?: string;
  characterId?: string;
}

const sameVariants = (left: readonly Variant[], right: readonly Variant[]) =>
  left.length === right.length &&
  left.every(
    (entry, index) =>
      entry.id === right[index]?.id &&
      entry.imageId === right[index]?.imageId &&
      entry.framing.zoom === right[index]?.framing.zoom &&
      entry.framing.x === right[index]?.framing.x &&
      entry.framing.y === right[index]?.framing.y,
  );

export function isSourceItem(item: TokenLibraryItem, source: VariantSource): boolean {
  return source.characterId
    ? item.characterId === source.characterId
    : source.creatureId !== undefined && item.creatureId === source.creatureId;
}

export function mirrorSource(
  doc: TabletopDocument,
  source: VariantSource,
  variants: readonly ArchiveVariant[],
  images: Readonly<Record<ImageId, string>>,
): TabletopDocument | null {
  const mirrored: Variant[] = variants.flatMap((entry) => {
    const imageId = assetImageId(entry.assetId);
    return doc.images[imageId] || images[imageId]
      ? [{ id: entry.id, imageId, framing: { ...entry.framing } }]
      : [];
  });
  const stale = doc.tokenLibrary.filter(
    (item) => isSourceItem(item, source) && !sameVariants(item.variants, mirrored),
  );
  if (mirrored.length === 0 || stale.length === 0) {
    return null;
  }
  const renamed = new Map(
    stale.flatMap((item) =>
      item.variants.flatMap((old) => {
        const same = mirrored.find((entry) => entry.imageId === old.imageId);
        return same ? [[`${item.id}:${old.id}`, same.id] as const] : [];
      }),
    ),
  );
  const staleIds = new Set(stale.map((item) => item.id));
  let next: TabletopDocument = {
    ...doc,
    images: { ...doc.images, ...images },
    tokenLibrary: doc.tokenLibrary.map((item) => {
      if (!staleIds.has(item.id)) {
        return item;
      }
      const kept = renamed.get(`${item.id}:${item.defaultVariantId}`) ?? item.defaultVariantId;
      return {
        ...item,
        variants: mirrored,
        defaultVariantId: mirrored.find((entry) => entry.id === kept)?.id ?? mirrored[0]!.id,
      };
    }),
    scenes: doc.scenes.map((scene) =>
      scene.tokens.some((token) => renamed.has(`${token.libraryId}:${token.variantId}`))
        ? {
            ...scene,
            tokens: scene.tokens.map((token) => {
              const variantId = renamed.get(`${token.libraryId}:${token.variantId}`);
              return variantId ? { ...token, variantId } : token;
            }),
          }
        : scene,
    ),
  };
  for (const item of stale) {
    next = retargetTokens(next, item.id);
  }
  return pruneImages(next);
}
