import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { collectImages, imageKey } from "@/utils/tabletop/editor/images";
import { playerScene } from "@/utils/tabletop/model/document";
import { findEntity } from "@/utils/tabletop/stage/gestures";
import { viewRectOf } from "@/utils/tabletop/stage/viewport";
import { readStored, writeStored } from "@/utils/storage";
import type { SheetLinks, Viewport } from "@/types/editor";
import type {
  LiveCamera,
  LivePlayer,
  LivePointer,
  LiveSettings,
  LiveStatus,
  LiveTarget,
  MoveRequestMessage,
  TokenPatchMessage,
} from "@/types/live";
import type { EntityRef, Point, TabletopDocument } from "@/types/tabletop";
import { z } from "zod";
import { openLiveChannel, type LiveChannel } from "@/utils/live/channel";
import {
  liveMoveTarget,
  liveInitiative,
  liveObjectImages,
  liveScene,
  packImages,
  presentPlayers,
  PRESENCE_TIMEOUT_MS,
  visibleWorld,
} from "@/utils/live/projection";
import { upMessageSchema } from "@/utils/live/protocol";

const settingsSchema = z.object({ followMaster: z.boolean(), ownTokensMovable: z.boolean() });
// Giving a token to a player is the permission to play it: moving, life and
// size start allowed, and the master can still lock it all from the console.
const DEFAULT_SETTINGS: LiveSettings = { followMaster: true, ownTokensMovable: true };
const PRUNE_MS = 5_000;
const SETTLE_MS = 80;

const keyByImage = new Map<string, string>();

async function keyAll(images: string[]) {
  await Promise.all(
    images
      .filter((image) => !keyByImage.has(image))
      .map(async (image) => keyByImage.set(image, await imageKey(image))),
  );
}

interface BroadcasterOptions {
  target: LiveTarget;
  document: TabletopDocument;
  viewport: Viewport;
  links: Pick<SheetLinks, "sheets" | "catalog">;
  assetIdOf?: (image: string) => string | undefined;
  assetVersion?: number;
  onMissingAssets?: () => void;
  onMoveRequest: (request: MoveRequestMessage, from: string | null, allowed: boolean) => void;
  onTokenPatch?: (request: TokenPatchMessage, from: string | null, allowed: boolean) => void;
}

function settingsKey(scope: string) {
  // v2: the old key stored "players may not move" as the default, which left
  // every table locked for players until the master found the switch.
  return `dicenode-live-v2:${scope}`;
}

function useLiveSettings(scope: string) {
  const [settings, setSettings] = useState<LiveSettings>(
    () => readStored(settingsKey(scope), settingsSchema) ?? DEFAULT_SETTINGS,
  );
  const update = useCallback(
    (patch: Partial<LiveSettings>) =>
      setSettings((current) => {
        const next = { ...current, ...patch };
        writeStored(settingsKey(scope), next);
        return next;
      }),
    [scope],
  );
  return [settings, update] as const;
}

export function useLiveBroadcaster({
  target,
  document,
  viewport,
  links,
  assetIdOf,
  assetVersion = 0,
  onMissingAssets,
  onMoveRequest,
  onTokenPatch,
}: BroadcasterOptions) {
  const [settings, updateSettings] = useLiveSettings(target.scope);
  const [status, setStatus] = useState<LiveStatus>("local");
  const [players, setPlayers] = useState<LivePlayer[]>([]);
  const [pointers, setPointers] = useState<ReadonlyMap<string, LivePointer>>(new Map());
  const [greetings, setGreetings] = useState(0);
  const channelRef = useRef<LiveChannel | null>(null);
  const revision = useRef(0);
  const documentRef = useRef(document);
  const sentImages = useRef(new Set<string>());
  const build = useRef(0);
  const pendingMoves = useRef(new Map<string, { ref: EntityRef; point: Point }>());
  const settleTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const frame = useRef<number | null>(null);
  const pendingPointers = useRef(new Map<string, LivePointer | null>());
  const pointerFrame = useRef<number | null>(null);

  const flushPointers = useCallback(() => {
    pointerFrame.current = null;
    const pending = pendingPointers.current;
    if (pending.size === 0) {
      return;
    }
    pendingPointers.current = new Map();
    setPointers((current) => {
      const next = new Map(current);
      for (const [clientId, pointer] of pending) {
        if (pointer) {
          next.set(clientId, pointer);
        } else {
          next.delete(clientId);
        }
      }
      return next;
    });
  }, []);

  const scene = playerScene(document);
  const camera: LiveCamera | null = settings.followMaster
    ? visibleWorld(viewRectOf(viewport))
    : null;

  const relayMove = useCallback((ref: EntityRef, point: Point) => {
    pendingMoves.current.set(`${ref.kind}:${ref.id}`, { ref, point });
    frame.current ??= requestAnimationFrame(() => {
      frame.current = null;
      const sceneNow = playerScene(documentRef.current);
      for (const move of pendingMoves.current.values()) {
        channelRef.current?.send({
          type: "move",
          sceneId: sceneNow.id,
          kind: move.ref.kind,
          id: move.ref.id,
          ...move.point,
          revision: revision.current,
        });
      }
      pendingMoves.current.clear();
    });
  }, []);

  const receive = useEffectEvent((data: unknown, from: string | null) => {
    const parsed = upMessageSchema.safeParse(data);
    if (!parsed.success) {
      return;
    }
    const message = parsed.data;
    const now = Date.now();
    if (message.type === "move-request") {
      onMoveRequest(message, from, settings.ownTokensMovable);
      // Let the other screens watch a player's drag instead of seeing the
      // token jump when it lands; the drop itself arrives as a snapshot.
      if (
        !message.final &&
        liveMoveTarget(documentRef.current, message, from, settings.ownTokensMovable)
      ) {
        relayMove({ kind: "token", id: message.tokenId }, { x: message.x, y: message.y });
      }
      return;
    }
    if (message.type === "token-patch") {
      onTokenPatch?.(message, from, settings.ownTokensMovable);
      return;
    }
    setPlayers((current) => {
      const others = current.filter((player) => player.clientId !== message.clientId);
      if (message.type === "presence" && message.leaving) {
        return others;
      }
      const known = current.find((player) => player.clientId === message.clientId);
      return known && now - known.seenAt < PRUNE_MS
        ? current
        : [
            ...others,
            { clientId: message.clientId, name: message.name, userId: from, seenAt: now },
          ];
    });
    if (message.type === "presence" && message.leaving) {
      pendingPointers.current.delete(message.clientId);
      setPointers((current) => {
        const next = new Map(current);
        next.delete(message.clientId);
        return next;
      });
      return;
    }
    if (message.type === "pointer") {
      // Five players moving fingers send up to 300 pointers a second; apply them
      // once per frame so the master's table re-renders at most once a frame.
      pendingPointers.current.set(
        message.clientId,
        message.point ? { clientId: message.clientId, name: message.name, ...message.point } : null,
      );
      pointerFrame.current ??= requestAnimationFrame(flushPointers);
      return;
    }
    if (message.type === "hello") {
      sentImages.current.clear();
      setGreetings((count) => count + 1);
    }
  });

  useEffect(() => {
    const channel = openLiveChannel({
      target,
      role: "master",
      onMessage: receive,
      onStatus: setStatus,
    });
    channelRef.current = channel;
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [target]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setPlayers((current) => {
        const present = presentPlayers(current, now);
        return present.length === current.length ? current : present;
      });
      setPointers((current) => {
        const present = new Map(
          [...current].filter(([clientId]) =>
            players.some(
              (player) => player.clientId === clientId && now - player.seenAt < PRESENCE_TIMEOUT_MS,
            ),
          ),
        );
        return present.size === current.size ? current : present;
      });
    }, PRUNE_MS);
    return () => clearInterval(timer);
  }, [players]);

  const send = useEffectEvent(async () => {
    const id = ++build.current;
    const raw = {
      scene: liveScene(scene, links.sheets, (id) => links.catalog.findCondition(id)?.name ?? id),
      objectImages: liveObjectImages(document, scene),
    };
    const images = collectImages(raw);
    await keyAll(images);
    if (id !== build.current || !channelRef.current) {
      return;
    }
    const keyOf = (image: string) => keyByImage.get(image);
    const packed = packImages(raw, keyOf) as typeof raw;
    const fresh: Record<string, string> = {};
    const assets: Record<string, string> = {};
    let missing = false;
    for (const image of images) {
      const key = keyOf(image);
      if (!key) {
        continue;
      }
      if (!sentImages.current.has(key)) {
        fresh[key] = image;
        sentImages.current.add(key);
      }
      const assetId = assetIdOf?.(image);
      if (assetId) {
        assets[key] = assetId;
      } else {
        missing = true;
      }
    }
    const index = document.scenes.findIndex((entry) => entry.id === scene.id);
    revision.current = Math.max(revision.current + 1, Date.now());
    const message = {
      type: "snapshot",
      revision: revision.current,
      title: document.title,
      sceneNumber: String(index + 1).padStart(2, "0"),
      scene: packed.scene,
      objectImages: packed.objectImages,
      images: fresh,
      assets: {},
      initiative: liveInitiative(document, scene),
      camera,
      ownTokensMovable: settings.ownTokensMovable,
    };
    channelRef.current.send(message, { ...message, images: {}, assets });
    if (missing && target.tabletopId !== null) {
      onMissingAssets?.();
    }
  });

  useEffect(() => {
    void send();
  }, [
    scene,
    document.initiative,
    document.objectLibrary,
    document.title,
    settings.ownTokensMovable,
    settings.followMaster,
    assetVersion,
    greetings,
    status,
    links.sheets,
    links.catalog,
  ]);

  const cameraKey = camera ? `${camera.x} ${camera.y} ${camera.width} ${camera.height}` : "";
  const sendCamera = useEffectEvent(() => channelRef.current?.send({ type: "camera", camera }));
  useEffect(() => {
    sendCamera();
  }, [cameraKey]);

  useEffect(() => {
    documentRef.current = document;
  }, [document]);

  const preview = useCallback(
    (sceneId: string, ref: EntityRef, point: Point | null) => {
      const live = playerScene(documentRef.current);
      const entity = findEntity(live, ref);
      if (sceneId !== live.id || !entity?.visible) {
        return;
      }
      const key = `${ref.kind}:${ref.id}`;
      clearTimeout(settleTimers.current.get(key));
      if (point === null) {
        // The drag ended (dropped or cancelled). The board clears its preview before
        // the move is written, so the document still holds the old position here:
        // sending it would snap the token back on every phone. Wait for the
        // document, then send where the entity really is.
        pendingMoves.current.delete(key);
        settleTimers.current.set(
          key,
          setTimeout(() => {
            settleTimers.current.delete(key);
            const sceneNow = playerScene(documentRef.current);
            const settled = findEntity(sceneNow, ref);
            if (settled?.visible) {
              channelRef.current?.send({
                type: "move",
                sceneId: sceneNow.id,
                kind: ref.kind,
                id: ref.id,
                x: settled.x,
                y: settled.y,
                revision: revision.current,
              });
            }
          }, SETTLE_MS),
        );
        return;
      }
      relayMove(ref, point);
    },
    [relayMove],
  );

  useEffect(
    () => () => {
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
      }
      if (pointerFrame.current !== null) {
        cancelAnimationFrame(pointerFrame.current);
      }
      settleTimers.current.forEach((timer) => clearTimeout(timer));
    },
    [],
  );

  const announceForge = useCallback(() => channelRef.current?.send({ type: "forge" }), []);

  return { status, players, pointers, settings, updateSettings, preview, announceForge };
}
