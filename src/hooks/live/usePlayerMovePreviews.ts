import { useEffect, useRef, useState } from "react";
import { clampToWorld } from "@/utils/tabletop/model/geometry";
import { acceptMoveRequest, liveMoveTarget } from "@/utils/live/projection";
import type { EditorStore } from "@/types/editor";
import type { MoveRequestMessage } from "@/types/live";
import type { Point, TabletopScene } from "@/types/tabletop";

const INACTIVITY_MS = 15_000;

interface Preview {
  sceneId: string;
  ownerId: string;
  origin: Point;
  point: Point;
}

export function usePlayerMovePreviews(store: EditorStore) {
  const [previews, setPreviews] = useState<ReadonlyMap<string, Preview>>(() => new Map());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const active = timers.current;
    return () => active.forEach((timer) => clearTimeout(timer));
  }, []);

  const clear = (id: string) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setPreviews((current) => {
      if (!current.has(id)) return current;
      const next = new Map(current);
      next.delete(id);
      return next;
    });
  };

  return {
    previews,
    receive(request: MoveRequestMessage, from: string | null, allowed: boolean) {
      const document = store.getSnapshot().document;
      if (request.final) {
        if (!liveMoveTarget(document, request, from, allowed)) return;
        store.execute(acceptMoveRequest(document, request, from, allowed));
        clear(request.tokenId);
        return;
      }
      const target = liveMoveTarget(document, request, from, allowed);
      if (!target || !from) return;
      const { scene, token } = target;
      clearTimeout(timers.current.get(token.id));
      timers.current.set(
        token.id,
        setTimeout(() => clear(token.id), INACTIVITY_MS),
      );
      setPreviews((current) =>
        new Map(current).set(token.id, {
          sceneId: scene.id,
          ownerId: from,
          origin: { x: token.x, y: token.y },
          point: clampToWorld(request),
        }),
      );
    },
  };
}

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
      !token.locked &&
      token.x === move.origin.x &&
      token.y === move.origin.y
      ? { ...token, ...move.point }
      : token;
  });
  return { ...scene, tokens };
}
