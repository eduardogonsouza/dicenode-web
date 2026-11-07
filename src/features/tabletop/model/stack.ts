import { MAX_OBJECTS, MAX_TOKENS } from "./limits";
import type { ObjectEntity, TabletopScene, TabletopStackEntry } from "@/types/tabletop";

export function defaultObjectStackOrder(layer: ObjectEntity["layer"], index: number): number {
  return layer === "above-tokens" ? MAX_TOKENS + index : -MAX_OBJECTS + index;
}

function layerRank(entry: TabletopStackEntry): number {
  if (entry.kind === "token") {
    return 1;
  }
  return entry.entity.layer === "above-tokens" ? 2 : 0;
}

export function getTabletopStackEntries(
  scene: Pick<TabletopScene, "tokens" | "objects">,
): TabletopStackEntry[] {
  const entries: TabletopStackEntry[] = [
    ...scene.objects.map((entity, sourceIndex) => ({
      kind: "object" as const,
      entity,
      order: entity.stackOrder ?? defaultObjectStackOrder(entity.layer, sourceIndex),
      sourceIndex,
    })),
    ...scene.tokens.map((entity, sourceIndex) => ({
      kind: "token" as const,
      entity,
      order: entity.stackOrder ?? sourceIndex,
      sourceIndex,
    })),
  ];
  return entries.sort(
    (left, right) =>
      left.order - right.order ||
      layerRank(left) - layerRank(right) ||
      left.sourceIndex - right.sourceIndex,
  );
}
