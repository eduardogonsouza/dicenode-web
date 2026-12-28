import { ASSET_PREFIX } from "@/utils/richDoc";
import { sameText } from "@/utils/search";
import type { RawItem } from "@/types/transfer";

const IMAGE_KEY = /assetIds?$/i;
const EMBEDDED = new RegExp(`${ASSET_PREFIX}([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})`, "gi");

function visit(value: unknown, key: string, found: Set<string>): void {
  if (typeof value === "string") {
    if (IMAGE_KEY.test(key) && value) {
      found.add(value);
    }
    for (const [, id] of value.matchAll(EMBEDDED)) {
      if (id) found.add(id);
    }
  } else if (Array.isArray(value)) {
    value.forEach((entry) => visit(entry, key, found));
  } else if (typeof value === "object" && value !== null) {
    Object.entries(value).forEach(([name, entry]) => visit(entry, name, found));
  }
}

export function imageIdsOf(value: unknown): string[] {
  const found = new Set<string>();
  visit(value, "", found);
  return [...found];
}

function swapped(value: unknown, key: string, ids: ReadonlyMap<string, string>): unknown {
  if (typeof value === "string") {
    return IMAGE_KEY.test(key)
      ? (ids.get(value) ?? null)
      : value.replace(EMBEDDED, (link, id: string) =>
          ids.has(id) ? `${ASSET_PREFIX}${ids.get(id)}` : link,
        );
  }
  if (Array.isArray(value)) {
    const entries = value.map((entry) => swapped(entry, key, ids));
    return IMAGE_KEY.test(key) ? entries.filter((entry) => entry !== null) : entries;
  }
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([name, entry]) => [name, swapped(entry, name, ids)]),
    );
  }
  return value;
}

export function swapImages(value: RawItem, ids: ReadonlyMap<string, string>): RawItem {
  return swapped(value, "", ids) as RawItem;
}

const withoutExtension = (name: string) => name.replace(/\.[^.]+$/, "");

export function findImage(name: string, files: readonly File[]): File | null {
  return (
    files.find((file) => sameText(file.name, name)) ??
    files.find((file) => sameText(withoutExtension(file.name), withoutExtension(name))) ??
    null
  );
}

export async function fileFromDataUrl(id: string, dataUrl: string): Promise<File> {
  const blob = await (await fetch(dataUrl)).blob();
  return new File([blob], `${id}.${blob.type.split("/")[1] ?? "png"}`, { type: blob.type });
}
