import { z } from "zod";
import { ASSET_PREFIX } from "@/utils/richDoc";
import type { ForgeDesign } from "@/types/forge";

export const MAX_DOCUMENT_SIDE = 2400;

const side = z.number().int().min(1).max(MAX_DOCUMENT_SIDE);

export const forgeDesignSchema = z.object({
  v: z.literal(1),
  width: side,
  height: side,
  templateId: z.string().nullable(),
  objects: z.array(z.record(z.string(), z.unknown())),
});

type DesignObject = Record<string, unknown>;

const ASSET_ID = /^asset:([0-9a-f-]{36})$/i;

const isObject = (value: unknown): value is DesignObject =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function parseDesign(raw: unknown): ForgeDesign | null {
  const parsed = forgeDesignSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export function assetIdOf(src: string): string | null {
  const match = ASSET_ID.exec(src.trim());
  return match?.[1] ? match[1].toLowerCase() : null;
}

function visitSources(object: DesignObject, visit: (src: string) => void): void {
  if (typeof object.src === "string") visit(object.src);
  if (isObject(object.clipPath)) visitSources(object.clipPath, visit);
  if (Array.isArray(object.objects)) {
    for (const child of object.objects) if (isObject(child)) visitSources(child, visit);
  }
}

export function collectSources(design: ForgeDesign): string[] {
  const sources: string[] = [];
  for (const object of design.objects) visitSources(object, (src) => sources.push(src));
  return sources;
}

type Rewrite = (src: string) => string | null;

function rewriteObject(object: DesignObject, rewrite: Rewrite): DesignObject | null {
  let next: DesignObject = object;
  const change = (key: string, value: unknown) => {
    if (next === object) next = { ...object };
    if (value === undefined) delete next[key];
    else next[key] = value;
  };

  if (typeof object.src === "string") {
    const src = rewrite(object.src);
    if (src === null) return null;
    if (src !== object.src) change("src", src);
  }
  if (isObject(object.clipPath)) {
    const clipPath = rewriteObject(object.clipPath, rewrite);
    if (clipPath !== object.clipPath) change("clipPath", clipPath ?? undefined);
  }
  if (Array.isArray(object.objects)) {
    const children = rewriteList(object.objects, rewrite);
    if (children !== object.objects) change("objects", children);
  }
  return next;
}

function rewriteList<T>(list: readonly T[], rewrite: Rewrite): T[] {
  let changed = false;
  const result: T[] = [];
  for (const item of list) {
    if (!isObject(item)) {
      result.push(item);
      continue;
    }
    const next = rewriteObject(item, rewrite);
    if (next !== item) changed = true;
    if (next !== null) result.push(next as T);
  }
  return changed ? result : (list as T[]);
}

function withObjects(design: ForgeDesign, objects: DesignObject[]): ForgeDesign {
  return objects === design.objects ? design : { ...design, objects };
}

const isAppPath = (src: string) => src.startsWith("/forge/");

export function storedDesign(
  design: ForgeDesign,
  assetByBlob: ReadonlyMap<string, string>,
): ForgeDesign {
  const objects = rewriteList(design.objects, (src) => {
    if (isAppPath(src)) return src;
    const assetId = assetIdOf(src);
    if (assetId) return `${ASSET_PREFIX}${assetId}`;
    const paired = assetByBlob.get(src);
    if (paired) return `${ASSET_PREFIX}${paired}`;
    throw new Error("forge-unstored-image");
  });
  return withObjects(design, objects);
}

export function resolveSources(
  design: ForgeDesign,
  urlByAsset: ReadonlyMap<string, string>,
): { design: ForgeDesign; missing: number } {
  let missing = 0;
  const objects = rewriteList(design.objects, (src) => {
    const assetId = assetIdOf(src);
    if (!assetId) return src;
    const url = urlByAsset.get(assetId);
    if (url) return url;
    missing += 1;
    return null;
  });
  return { design: withObjects(design, objects), missing };
}

export const MAX_DOCUMENT_BYTES = 50 * 1024 * 1024;
