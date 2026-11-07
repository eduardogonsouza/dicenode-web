import { MAX_OBJECTS, MAX_TOKENS } from "./limits";
import type { ObjectEntity, TabletopScene, TokenEntity } from "./types";

export type TabletopStackEntry =
  | { kind: "token"; entity: TokenEntity; order: number; sourceIndex: number }
  | { kind: "object"; entity: ObjectEntity; order: number; sourceIndex: number };

function finiteOr(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) ? value : fallback;
}

function band(entry: TabletopStackEntry): number {
  if (entry.kind === "token") {
    return 1;
  }
  return entry.entity.layer === "above-tokens" ? 2 : 0;
}

export function defaultObjectStackOrder(layer: ObjectEntity["layer"], index: number): number {
  return layer === "above-tokens" ? MAX_TOKENS + index : -MAX_OBJECTS + index;
}

export function getTabletopStackEntries(
  scene: Pick<TabletopScene, "tokens" | "objects">,
): TabletopStackEntry[] {
  const entries: TabletopStackEntry[] = [
    ...scene.objects.map((entity, sourceIndex) => ({
      kind: "object" as const,
      entity,
      order: finiteOr(entity.stackOrder, defaultObjectStackOrder(entity.layer, sourceIndex)),
      sourceIndex,
    })),
    ...scene.tokens.map((entity, sourceIndex) => ({
      kind: "token" as const,
      entity,
      order: finiteOr(entity.stackOrder, sourceIndex),
      sourceIndex,
    })),
  ];

  return entries.sort(
    (left, right) =>
      left.order - right.order || band(left) - band(right) || left.sourceIndex - right.sourceIndex,
  );
}
