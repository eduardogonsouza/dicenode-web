import { z } from "zod";
import type { TabletopDocument, TabletopScene } from "@/types/tabletop";
import { parseScene } from "@/utils/tabletop/model/schema";

export const PEER_TIMEOUT_MS = 12_000;

const SCENE = "scene:";
const META = "meta:";
const ORDER = "order";
const LOCAL_ONLY = new Set(["scenes", "activeSceneId"]);
const sceneOrder = z.array(z.string());

export interface Stamp {
  clock: number;
  session: string;
}

export interface PeerEdit extends Stamp {
  key: string;
  value: unknown;
}

export interface PeerPresence {
  session: string;
  active: number;
  joining: boolean;
  seenAt: number;
}

export function isNewer(next: Stamp, current: Stamp | undefined): boolean {
  if (!current) return true;
  if (next.clock !== current.clock) return next.clock > current.clock;
  return next.session > current.session;
}

function scenesById(document: TabletopDocument) {
  return new Map(document.scenes.map((scene) => [scene.id, scene]));
}

function sharedMetaKeys(document: TabletopDocument): string[] {
  return Object.keys(document).filter((key) => !LOCAL_ONLY.has(key));
}

function metaOf(document: TabletopDocument, key: string): unknown {
  return (document as unknown as Record<string, unknown>)[key];
}

export function changedKeys(before: TabletopDocument, after: TabletopDocument): string[] {
  const keys: string[] = [];
  const beforeScenes = scenesById(before);
  const afterScenes = scenesById(after);
  for (const id of new Set([...beforeScenes.keys(), ...afterScenes.keys()])) {
    if (beforeScenes.get(id) !== afterScenes.get(id)) keys.push(`${SCENE}${id}`);
  }
  const beforeOrder = before.scenes.map((scene) => scene.id).join("\n");
  if (beforeOrder !== after.scenes.map((scene) => scene.id).join("\n")) keys.push(ORDER);
  for (const key of new Set([...sharedMetaKeys(before), ...sharedMetaKeys(after)])) {
    if (!Object.is(metaOf(before, key), metaOf(after, key))) keys.push(`${META}${key}`);
  }
  return keys;
}

export function allKeys(document: TabletopDocument): string[] {
  return [
    ORDER,
    ...document.scenes.map((scene) => `${SCENE}${scene.id}`),
    ...sharedMetaKeys(document).map((key) => `${META}${key}`),
  ];
}

export function valueOf(document: TabletopDocument, key: string): unknown {
  if (key === ORDER) return document.scenes.map((scene) => scene.id);
  if (key.startsWith(SCENE)) {
    return document.scenes.find((scene) => `${SCENE}${scene.id}` === key) ?? null;
  }
  return metaOf(document, key.slice(META.length)) ?? null;
}

function rebuild(
  document: TabletopDocument,
  scenes: Map<string, TabletopScene>,
  order: string[],
  meta: Record<string, unknown>,
): TabletopDocument | null {
  const ordered = order.flatMap((id) => scenes.get(id) ?? []);
  const rest = [...scenes.values()].filter((scene) => !order.includes(scene.id));
  const next = { ...document, ...meta, scenes: [...ordered, ...rest] } as TabletopDocument;
  const first = next.scenes[0];
  if (!first) return null;
  return next.scenes.some((scene) => scene.id === next.activeSceneId)
    ? next
    : { ...next, activeSceneId: first.id };
}

function applyTo(
  document: TabletopDocument,
  edits: readonly PeerEdit[],
  scenes: Map<string, TabletopScene>,
): TabletopDocument | null {
  let order = document.scenes.map((scene) => scene.id);
  const meta: Record<string, unknown> = {};
  for (const edit of edits) {
    if (edit.key === ORDER) {
      order = sceneOrder.parse(edit.value);
    } else if (edit.key.startsWith(SCENE)) {
      const id = edit.key.slice(SCENE.length);
      if (edit.value === null) scenes.delete(id);
      else scenes.set(id, parseScene(edit.value));
    } else if (edit.key.startsWith(META)) {
      meta[edit.key.slice(META.length)] = edit.value;
    }
  }
  return rebuild(document, scenes, order, meta);
}

export function acceptedEdits(edits: readonly PeerEdit[], stamps: ReadonlyMap<string, Stamp>) {
  return edits.filter((edit) => isNewer(edit, stamps.get(edit.key)));
}

export function applyEdits(
  document: TabletopDocument,
  edits: readonly PeerEdit[],
  stamps: Map<string, Stamp>,
): TabletopDocument {
  const accepted = acceptedEdits(edits, stamps);
  if (accepted.length === 0) return document;
  try {
    const next = applyTo(document, accepted, scenesById(document));
    if (!next) return document;
    for (const { key, clock, session } of accepted) stamps.set(key, { clock, session });
    return next;
  } catch {
    return document;
  }
}

export function documentFromState(
  document: TabletopDocument,
  edits: readonly PeerEdit[],
  stamps: Map<string, Stamp>,
): TabletopDocument | null {
  try {
    const next = applyTo(document, edits, new Map());
    if (!next) return null;
    stamps.clear();
    for (const { key, clock, session } of edits) stamps.set(key, { clock, session });
    return next;
  } catch {
    return null;
  }
}

export function electLeader(self: PeerPresence, peers: Iterable<PeerPresence>, now: number) {
  const live = [self, ...[...peers].filter((peer) => now - peer.seenAt < PEER_TIMEOUT_MS)];
  const settled = live.filter((peer) => !peer.joining);
  const pool = settled.length > 0 ? settled : live;
  return pool.reduce((best, peer) => {
    if (peer.active !== best.active) return peer.active > best.active ? peer : best;
    return peer.session < best.session ? peer : best;
  }).session;
}
