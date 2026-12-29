import type { Point, TabletopScene } from "@/types/tabletop";
import { useMemo, useRef, useState } from "react";
import { createId } from "@/utils/id";
import { clampToWorld } from "@/utils/tabletop/model/geometry";
import { playerScene } from "@/utils/tabletop/model/document";
import { moveToken } from "@/utils/tabletop/model/operations";
import { acceptMoveRequest, liveMoveTarget } from "@/utils/live/projection";
import type { EditorStore } from "@/types/editor";
import type { DragDeniedMessage, DragMessage } from "@/types/live";

export const HOLD_TIMEOUT_MS = 5_000;

export interface Holder {
  by: string;
  name: string;
  dragId: string;
  at: Point;
  lastSeen: number;
  master: boolean;
}

export type Holds = ReadonlyMap<string, Holder>;

function withHolder(holds: Holds, tokenId: string, holder: Holder | null): Holds {
  const next = new Map(holds);
  if (holder) {
    next.set(tokenId, holder);
  } else {
    next.delete(tokenId);
  }
  return next;
}

export function grab(
  holds: Holds,
  tokenId: string,
  holder: Holder,
): { holds: Holds; granted: boolean; preempted?: Holder } {
  const current = holds.get(tokenId);
  if (!current || current.dragId === holder.dragId || holder.master) {
    const preempted = current && current.by !== holder.by ? current : undefined;
    return {
      holds: withHolder(holds, tokenId, holder),
      granted: true,
      ...(preempted && { preempted }),
    };
  }
  return { holds, granted: false };
}

export function follow(
  holds: Holds,
  tokenId: string,
  dragId: string,
  at: Point,
  now: number,
): Holds {
  const current = holds.get(tokenId);
  if (!current || current.dragId !== dragId) {
    return holds;
  }
  return withHolder(holds, tokenId, { ...current, at, lastSeen: now });
}

export function release(
  holds: Holds,
  tokenId: string,
  dragId: string,
): { holds: Holds; finalAt: Point | null } {
  const current = holds.get(tokenId);
  if (!current || current.dragId !== dragId) {
    return { holds, finalAt: null };
  }
  return { holds: withHolder(holds, tokenId, null), finalAt: current.at };
}

export function expire(
  holds: Holds,
  now: number,
): { holds: Holds; expired: Array<[string, Holder]> } {
  const expired = [...holds].filter(
    ([, holder]) => !holder.master && now - holder.lastSeen > HOLD_TIMEOUT_MS,
  );
  if (expired.length === 0) {
    return { holds, expired };
  }
  const next = new Map(holds);
  expired.forEach(([tokenId]) => next.delete(tokenId));
  return { holds: next, expired };
}

export function isOwnEcho(dragId: string | undefined, localDragId: string | null): boolean {
  return dragId !== undefined && localDragId !== null && dragId === localDragId;
}

const MASTER = "master";

export interface DragOutcome {
  tokenId: string;
  move?: Point & { dragId?: string };
  hold?: string | null;
  denied?: Omit<DragDeniedMessage, "type" | "tokenId">;
}

interface Preview {
  sceneId: string;
  ownerId: string;
  point: Point;
}

function deniedAt(
  store: EditorStore,
  request: DragMessage,
  reason: DragDeniedMessage["reason"],
  name: string | null = null,
): DragOutcome {
  const token = playerScene(store.getSnapshot().document).tokens.find(
    (entry) => entry.id === request.tokenId,
  );
  return {
    tokenId: request.tokenId,
    denied: {
      dragId: request.dragId,
      x: token?.x ?? request.x,
      y: token?.y ?? request.y,
      reason,
      name,
    },
  };
}

export function usePlayerMovePreviews(store: EditorStore) {
  const [holds, setHolds] = useState<Holds>(() => new Map());
  const holdsRef = useRef<Holds>(holds);
  const commit = (next: Holds) => {
    holdsRef.current = next;
    setHolds(next);
  };

  const sceneId = playerScene(store.getSnapshot().document).id;
  const previews = useMemo(() => {
    const map = new Map<string, Preview>();
    for (const [tokenId, holder] of holds) {
      if (!holder.master) {
        map.set(tokenId, { sceneId, ownerId: holder.by, point: holder.at });
      }
    }
    return map;
  }, [holds, sceneId]);

  return {
    previews,
    holderNames: () =>
      Object.fromEntries([...holdsRef.current].map(([tokenId, { name }]) => [tokenId, name])),
    drag(
      request: DragMessage,
      from: string | null,
      allowed: boolean,
      name: string,
    ): DragOutcome | null {
      const document = store.getSnapshot().document;
      const at = clampToWorld(request);
      const target = liveMoveTarget(document, request, from, allowed);
      if (!target || !from) {
        const token = playerScene(document).tokens.find((entry) => entry.id === request.tokenId);
        const holder = holdsRef.current.get(request.tokenId);
        if (holder?.dragId === request.dragId) {
          commit(release(holdsRef.current, request.tokenId, request.dragId).holds);
        }
        return deniedAt(store, request, token && !token.visible ? "hidden" : "locked");
      }
      const now = Date.now();
      const regrab = request.phase !== "grab" && !holdsRef.current.has(request.tokenId);
      if (request.phase === "grab" || regrab) {
        const result = grab(holdsRef.current, request.tokenId, {
          by: from,
          name,
          dragId: request.dragId,
          at,
          lastSeen: now,
          master: false,
        });
        if (!result.granted) {
          return deniedAt(
            store,
            request,
            "held",
            holdsRef.current.get(request.tokenId)?.name ?? null,
          );
        }
        commit(result.holds);
        if (request.phase === "grab") {
          return { tokenId: request.tokenId, hold: name, move: { ...at, dragId: request.dragId } };
        }
      }
      const holder = holdsRef.current.get(request.tokenId);
      if (holder?.dragId !== request.dragId) {
        return holder ? deniedAt(store, request, "held", holder.name) : null;
      }
      if (request.phase === "move") {
        commit(follow(holdsRef.current, request.tokenId, request.dragId, at, now));
        return {
          tokenId: request.tokenId,
          move: { ...at, dragId: request.dragId },
          ...(regrab ? { hold: name } : {}),
        };
      }
      commit(release(holdsRef.current, request.tokenId, request.dragId).holds);
      store.executeForPlayer(acceptMoveRequest(document, { ...request, ...at }, from, allowed));
      return { tokenId: request.tokenId, hold: null, move: { ...at, dragId: request.dragId } };
    },
    masterGrab(tokenId: string, at: Point): DragOutcome | null {
      const held = holdsRef.current.get(tokenId);
      if (held?.master) {
        holdsRef.current = follow(holdsRef.current, tokenId, held.dragId, at, Date.now());
        return null;
      }
      const result = grab(holdsRef.current, tokenId, {
        by: MASTER,
        name: "Mestre",
        dragId: createId("drag"),
        at,
        lastSeen: Date.now(),
        master: true,
      });
      commit(result.holds);
      return result.preempted
        ? {
            tokenId,
            hold: "Mestre",
            denied: {
              dragId: result.preempted.dragId,
              x: at.x,
              y: at.y,
              reason: "preempted",
              name: "Mestre",
            },
          }
        : null;
    },
    masterRelease(tokenId: string): DragOutcome | null {
      const held = holdsRef.current.get(tokenId);
      if (!held?.master) {
        return null;
      }
      commit(release(holdsRef.current, tokenId, held.dragId).holds);
      return { tokenId, hold: null };
    },
    expire(): DragOutcome[] {
      const result = expire(holdsRef.current, Date.now());
      if (result.expired.length === 0) {
        return [];
      }
      commit(result.holds);
      return result.expired.map(([tokenId, holder]) => {
        const document = store.getSnapshot().document;
        store.executeForPlayer(moveToken(document, playerScene(document).id, tokenId, holder.at));
        return { tokenId, hold: null, move: holder.at };
      });
    },
  };
}

export type DragArbiter = ReturnType<typeof usePlayerMovePreviews>;

export function sceneWithPlayerMoves(
  scene: TabletopScene,
  previews: ReadonlyMap<string, Preview>,
): TabletopScene {
  if (previews.size === 0) return scene;
  const tokens = scene.tokens.map((token) => {
    const move = previews.get(token.id);
    return move?.sceneId === scene.id &&
      move.ownerId === token.ownerId &&
      token.visible &&
      !token.locked
      ? { ...token, ...move.point }
      : token;
  });
  return { ...scene, tokens };
}
