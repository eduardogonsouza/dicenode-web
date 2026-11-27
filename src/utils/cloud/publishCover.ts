import { z } from "zod";
import { uploadAsset } from "@/api/archive";
import { setTabletopCover } from "@/api/campaigns";
import { coverKey, coverScene } from "@/utils/campaigns/cover";
import { liveObjectImages } from "@/utils/live/projection";
import { extensionOf } from "@/utils/tabletop/editor/imageFiles";
import { readStored, writeStored } from "@/utils/storage";
import type { TabletopDocument } from "@/types/tabletop";

const storageKey = (tabletopId: string) => `dicenode-cover:${tabletopId}`;

async function digest(text: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

const queues = new Map<string, Promise<void>>();

export function publishCover(tabletopId: string, document: TabletopDocument) {
  const next = (queues.get(tabletopId) ?? Promise.resolve()).then(() =>
    uploadCover(tabletopId, document),
  );
  queues.set(tabletopId, next);
  void next.finally(() => {
    if (queues.get(tabletopId) === next) queues.delete(tabletopId);
  });
  return next;
}

async function uploadCover(tabletopId: string, document: TabletopDocument) {
  try {
    const scene = coverScene(document);
    const key = await digest(coverKey(scene));
    if (readStored(storageKey(tabletopId), z.string()) === key) return;
    const { renderCover } = await import("@/utils/campaigns/renderCover");
    const images = new Map(Object.entries(liveObjectImages(document, scene)));
    const blob = await renderCover(scene, images);
    const asset = await uploadAsset(blob, `capa.${extensionOf(blob)}`);
    await setTabletopCover(tabletopId, asset.id);
    writeStored(storageKey(tabletopId), key);
  } catch (error) {
    console.warn("Não foi possível atualizar a capa da mesa.", error);
  }
}
