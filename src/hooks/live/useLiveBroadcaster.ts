import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { collectImages, imageKey } from "@/utils/tabletop/editor/images";
import { playerScene } from "@/utils/tabletop/model/document";
import { findEntity, type Sketch } from "@/utils/tabletop/stage/gestures";
import { viewRectOf } from "@/utils/tabletop/stage/viewport";
import { readStored, writeStored } from "@/utils/storage";
import type { SheetLinks, Viewport } from "@/types/editor";
import type {
  DrawRequestMessage,
  LiveCamera,
  LivePlayer,
  LivePoll,
  LivePointer,
  LiveRuler,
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
  liveClocks,
  liveResources,
  liveMoveTarget,
  liveInitiative,
  liveObjectImages,
  liveScene,
  liveSoundtrack,
  packImages,
  presentPlayers,
  PRESENCE_TIMEOUT_MS,
  visibleWorld,
} from "@/utils/live/projection";
import { upMessageSchema } from "@/utils/live/protocol";

const settingsSchema = z.object({
  followMaster: z.boolean(),
  ownTokensMovable: z.boolean(),
  playersDraw: z.boolean().catch(false),
  playerSound: z.boolean().catch(true),
});
const DEFAULT_SETTINGS: LiveSettings = {
  followMaster: true,
  ownTokensMovable: true,
  playersDraw: false,
  playerSound: true,
};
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
  leading?: boolean;
  onMoveRequest: (request: MoveRequestMessage, from: string | null, allowed: boolean) => void;
  onTokenPatch?: (request: TokenPatchMessage, from: string | null, allowed: boolean) => void;
  onDrawRequest?: (request: DrawRequestMessage, from: string | null, allowed: boolean) => void;
}

function settingsKey(scope: string) {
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
  leading = true,
  onMoveRequest,
  onTokenPatch,
  onDrawRequest,
}: BroadcasterOptions) {
  const [settings, updateSettings] = useLiveSettings(target.scope);
  const [status, setStatus] = useState<LiveStatus>("local");
  const [players, setPlayers] = useState<LivePlayer[]>([]);
  const [pointers, setPointers] = useState<ReadonlyMap<string, LivePointer>>(new Map());
  const [greetings, setGreetings] = useState(0);
  const [pause, setPause] = useState<string | null>(null);
  const [poll, setPoll] = useState<LivePoll | null>(null);
  const [votes, setVotes] = useState<ReadonlyMap<string, number>>(new Map());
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
    if (message.type === "draw-request") {
      onDrawRequest?.(message, from, settings.playersDraw);
      return;
    }
    if (message.type === "vote") {
      if (poll && message.pollId === poll.id && message.option < poll.options.length) {
        setVotes((current) => new Map(current).set(from ?? message.clientId, message.option));
      }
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
    if (!leading) {
      return;
    }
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
  }, [target, leading]);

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
      pause,
      clocks: liveClocks(document),
      resources: liveResources(document),
      poll,
      playersDraw: settings.playersDraw,
      soundtrack: settings.playerSound ? liveSoundtrack(document, scene) : null,
      display: { conditionIcons: document.options.conditionIcons, auras: document.options.auras },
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
    document.clocks,
    document.resources,
    document.objectLibrary,
    document.audioLibrary,
    document.options,
    document.title,
    settings.ownTokensMovable,
    settings.followMaster,
    settings.playersDraw,
    settings.playerSound,
    assetVersion,
    greetings,
    status,
    leading,
    links.sheets,
    links.catalog,
  ]);

  const sendPause = useEffectEvent(() => channelRef.current?.send({ type: "pause", pause }));
  useEffect(() => {
    sendPause();
  }, [pause]);

  const sendPoll = useEffectEvent(() => channelRef.current?.send({ type: "poll", poll }));
  useEffect(() => {
    sendPoll();
  }, [poll]);

  const openPoll = useCallback((next: LivePoll | null) => {
    setPoll(next);
    setVotes(new Map());
  }, []);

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

  const ping = useCallback(
    (point: Point) =>
      channelRef.current?.send({
        type: "ping",
        sceneId: playerScene(documentRef.current).id,
        x: point.x,
        y: point.y,
      }),
    [],
  );

  const sketch = useCallback(
    ({ points, color, size }: Sketch) =>
      channelRef.current?.send({
        type: "sketch",
        sceneId: playerScene(documentRef.current).id,
        points,
        color,
        size,
      }),
    [],
  );

  const pendingRuler = useRef<LiveRuler | null>(null);
  const rulerFrame = useRef<number | null>(null);
  const ruler = useCallback((shown: LiveRuler | null) => {
    pendingRuler.current = shown;
    rulerFrame.current ??= requestAnimationFrame(() => {
      rulerFrame.current = null;
      channelRef.current?.send({
        type: "ruler",
        sceneId: playerScene(documentRef.current).id,
        ruler: pendingRuler.current,
      });
    });
  }, []);

  return {
    status,
    players,
    pointers,
    settings,
    updateSettings,
    preview,
    announceForge,
    ping,
    sketch,
    ruler,
    pause,
    setPause,
    poll,
    votes,
    openPoll,
  };
}
