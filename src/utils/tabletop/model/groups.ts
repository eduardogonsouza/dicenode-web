import type {
  EntityRef,
  ReversibleDocumentCommand,
  TabletopDocument,
  TabletopScene,
} from "@/types/tabletop";
import { patchScene } from "./operations";

const refKey = ({ kind, id }: EntityRef) => `${kind}:${id}`;

function membersOf(scene: TabletopScene) {
  return [
    ...scene.tokens.map(({ id, groupId }) => ({ ref: { kind: "token", id } as const, groupId })),
    ...scene.objects.map(({ id, groupId }) => ({ ref: { kind: "object", id } as const, groupId })),
  ];
}

export function groupIdsOf(scene: TabletopScene, refs: readonly EntityRef[]): (string | null)[] {
  const chosen = new Set(refs.map(refKey));
  const found = membersOf(scene).filter(({ ref }) => chosen.has(refKey(ref)));
  return [...new Set(found.map(({ groupId }) => groupId ?? null))];
}

export function withGroups(scene: TabletopScene, refs: readonly EntityRef[]): EntityRef[] {
  const groups = new Set(groupIdsOf(scene, refs).filter((id) => id !== null));
  if (groups.size === 0) {
    return [...refs];
  }
  const chosen = new Set(refs.map(refKey));
  const joined = membersOf(scene)
    .filter(({ ref, groupId }) => groupId && groups.has(groupId) && !chosen.has(refKey(ref)))
    .map(({ ref }) => ref);
  return [...refs, ...joined];
}

export function setGroup(
  document: TabletopDocument,
  sceneId: string,
  refs: readonly EntityRef[],
  groupId: string | undefined,
): ReversibleDocumentCommand | null {
  const chosen = new Set(refs.map(refKey));
  const assign = <T extends { id: string; groupId?: string }>(
    kind: EntityRef["kind"],
    entity: T,
  ): T => (chosen.has(refKey({ kind, id: entity.id })) ? { ...entity, groupId } : entity);
  return patchScene(document, sceneId, (scene) => ({
    tokens: scene.tokens.map((entity) => assign("token", entity)),
    objects: scene.objects.map((entity) => assign("object", entity)),
  }));
}
