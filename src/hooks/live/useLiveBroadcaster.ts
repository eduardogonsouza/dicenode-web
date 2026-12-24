import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { forgePath } from "@/api/forge";
import { useForge } from "@/hooks/forge/queries";
import { collectImages, imageKey } from "@/utils/tabletop/editor/images";
import { sendAudio } from "@/utils/live/audio";
import { soundtrackPosition } from "@/utils/tabletop/editor/audio";
import type { AudioLibraryItem } from "@/types/tabletop";
import { playerScene } from "@/utils/tabletop/model/document";
import { findEntity, type Sketch } from "@/utils/tabletop/stage/gestures";
import { viewRectOf } from "@/utils/tabletop/stage/viewport";
import { withCampaignPools } from "@/utils/campaigns/resource";
import { useLiveMark } from "@/utils/shell/liveTable";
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
  TokenPatchMessage,
} from "@/types/live";
import type { EntityRef, Point, TabletopDocument } from "@/types/tabletop";
import { z } from "zod";
import { openLiveChannel, type LiveChannel } from "@/utils/live/channel";
import {
  liveClocks,
  liveResources,
  liveInitiative,
  liveObjectImages,
  liveScene,
  liveSoundtrack,
  packImages,
  presentPlayers,
  PRESENCE_TIMEOUT_MS,
  visibleWorld,
} from "@/utils/live/projection";
import { LIVE_PROTOCOL, upMessageSchema } from "@/utils/live/protocol";
import type { DragArbiter, DragOutcome } from "@/hooks/live/usePlayerMovePreviews";

const WAITING_PAUSE = "O mestre está preparando a mesa.";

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
const ASSET_BATCH_MS = 300;
const HOLD_TICK_MS = 1_000;

let keyByImage = new Map<string, string>();

async function keyAll(images: string[]) {
  const known = keyByImage;
  const keys = new Map(
    await Promise.all(
      images.map(async (image) => [image, known.get(image) ?? (await imageKey(image))] as const),
    ),
  );
  keyByImage = keys;
  return keys;
}

interface BroadcasterOptions {
  target: LiveTarget;
  document: TabletopDocument;
  viewport: Viewport;
  links: Pick<SheetLinks, "sheets" | "catalog" | "resource">;
  assetIdOf?: (key: string) => string | undefined;
  assetVersion?: number;
  leading?: boolean;
  drags?: DragArbiter;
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
  leading = true,
  drags,
  onTokenPatch,
  onDrawRequest,
}: BroadcasterOptions) {
  const [settings, updateSettings] = useLiveSettings(target.scope);
  const [status, setStatus] = useState<LiveStatus>("local");
  const [players, setPlayers] = useState<LivePlayer[]>([]);
  const [pointers, setPointers] = useState<ReadonlyMap<string, LivePointer>>(new Map());
  const [greetings, setGreetings] = useState(0);
  const [pause, setPause] = useState<string | null>(null);
  const shownPause = pause ?? (document.shownToPlayers ? null : WAITING_PAUSE);
  useLiveMark(leading && document.shownToPlayers ? target.tabletopId : null);
  const [poll, setPoll] = useState<LivePoll | null>(null);
  const [votes, setVotes] = useState<ReadonlyMap<string, number>>(new Map());
  const [highlight, setHighlight] = useState<string | null>(null);
  const forge = useForge(
    highlight !== null && target.tabletopId !== null
      ? forgePath({ tabletopId: target.tabletopId })
      : null,
  );
  if (
    highlight !== null &&
    forge.data &&
    !forge.data.documents.some((entry) => entry.id === highlight && entry.shared)
  ) {
    setHighlight(null);
  }
  const channelRef = useRef<LiveChannel | null>(null);
  const revision = useRef(0);
  const documentRef = useRef(document);
  const sentImages = useRef(new Set<string>());
  const build = useRef(0);
  const pendingMoves = useRef(new Map<string, { ref: EntityRef; point: Point; dragId?: string }>());
  const settleTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const frame = useRef<number | null>(null);
  const pendingPointers = useRef(new Map<string, LivePointer | null>());
  const pointerFrame = useRef<number | null>(null);
  const assetSendTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastAssetVersion = useRef(assetVersion);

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

  const relayMove = useCallback((ref: EntityRef, point: Point, dragId?: string) => {
    pendingMoves.current.set(`${ref.kind}:${ref.id}`, { ref, point, dragId });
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
          ...(move.dragId ? { dragId: move.dragId } : {}),
        });
      }
      pendingMoves.current.clear();
    });
  }, []);

  const sendOutcome = useCallback(
    (outcome: DragOutcome | null) => {
      if (!outcome) {
        return;
      }
      const { tokenId, move, hold, denied } = outcome;
      if (denied) {
        channelRef.current?.send({ type: "drag-denied", tokenId, ...denied });
      }
      if (hold !== undefined) {
        channelRef.current?.send({ type: "hold", tokenId, name: hold });
      }
      if (move) {
        relayMove({ kind: "token", id: tokenId }, { x: move.x, y: move.y }, move.dragId);
      }
    },
    [relayMove],
  );

  const expireHolds = useEffectEvent(() => drags?.expire().forEach(sendOutcome));
  useEffect(() => {
    const timer = setInterval(() => expireHolds(), HOLD_TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const receive = useEffectEvent((data: unknown, from: string | null) => {
    const parsed = upMessageSchema.safeParse(data);
    if (!parsed.success) {
      return;
    }
    const message = parsed.data;
    const now = Date.now();
    if (message.type === "drag") {
      const name = players.find((player) => player.userId === from)?.name ?? "Um jogador";
      sendOutcome(drags?.drag(message, from, settings.ownTokensMovable, name) ?? null);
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
      if (message.type === "presence" && message.leaving) {
        return current.filter((player) => player.clientId !== message.clientId);
      }
      const known = current.find((player) => player.clientId === message.clientId);
      const nextPending =
        message.type === "presence" ? (message.pendingImages ?? 0) : (known?.pendingImages ?? 0);
      if (
        known &&
        now - known.seenAt < PRUNE_MS &&
        (known.pendingImages ?? 0) === nextPending &&
        known.name === message.name
      ) {
        return current;
      }
      const updated: LivePlayer = {
        clientId: message.clientId,
        name: message.name,
        userId: from,
        seenAt: now,
        pendingImages: nextPending,
      };
      return known
        ? current.map((player) => (player.clientId === message.clientId ? updated : player))
        : [...current, updated];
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

  const music = settings.playerSound
    ? document.audioLibrary.find((item) => item.id === scene.audio.trackId)
    : undefined;
  const musicId = music?.id;
  const blobId = music?.blobId;

  useEffect(() => {
    if (!musicId || !leading) return;
    const timer = setInterval(() => {
      const position = soundtrackPosition(musicId);
      if (position !== undefined) {
        channelRef.current?.send({ type: "music-position", id: musicId, position });
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [musicId, leading]);

  useEffect(() => {
    const channel = channelRef.current;
    if (!channel || !musicId || !blobId) return;
    const controller = new AbortController();
    void sendAudio(
      channel,
      { id: musicId, url: null, volume: 1, loop: true },
      blobId,
      false,
      controller.signal,
    );
    return () => controller.abort();
  }, [musicId, blobId, greetings, leading, target, status]);

  function shareEffect(item: AudioLibraryItem) {
    const channel = channelRef.current;
    if (settings.playerSound && channel) {
      void sendAudio(
        channel,
        { id: item.id, url: item.url, volume: item.volume, loop: false },
        item.blobId,
        true,
      );
    }
  }

  const send = useEffectEvent(async () => {
    const id = ++build.current;
    const raw = {
      scene: liveScene(
        withCampaignPools(scene, links.resource),
        links.sheets,
        (id) => links.catalog.findCondition(id)?.name ?? id,
        document,
      ),
      objectImages: liveObjectImages(document, scene),
    };
    const images = collectImages(raw);
    const keys = await keyAll(images);
    if (id !== build.current || !channelRef.current) {
      return;
    }
    const keyOf = (image: string) => keys.get(image);
    const packed = packImages(raw, keyOf) as typeof raw;
    const fresh: Record<string, string> = {};
    const assets: Record<string, string> = {};
    for (const image of images) {
      const key = keyOf(image);
      if (!key) {
        continue;
      }
      if (!sentImages.current.has(key)) {
        fresh[key] = image;
        sentImages.current.add(key);
      }
      const assetId = assetIdOf?.(key);
      if (assetId) {
        assets[key] = assetId;
      }
    }
    const index = document.scenes.findIndex((entry) => entry.id === scene.id);
    revision.current = Math.max(revision.current + 1, Date.now());
    const message = {
      type: "snapshot",
      protocol: LIVE_PROTOCOL,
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
      pause: shownPause,
      clocks: liveClocks(document),
      resources: liveResources(document),
      poll,
      highlight,
      playersDraw: settings.playersDraw,
      soundtrack: settings.playerSound ? liveSoundtrack(document, scene) : null,
      musicPosition: musicId ? soundtrackPosition(musicId) : undefined,
      display: { conditionIcons: document.options.conditionIcons, auras: document.options.auras },
    };
    channelRef.current.send(message, { ...message, images: {}, assets });
  });

  const sendNow = useEffectEvent(() => {
    clearTimeout(assetSendTimer.current);
    assetSendTimer.current = undefined;
    void send();
  });

  useEffect(() => {
    sendNow();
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
    greetings,
    status,
    leading,
    links.sheets,
    links.catalog,
    links.resource,
  ]);

  useEffect(() => {
    if (assetVersion === lastAssetVersion.current) {
      return;
    }
    lastAssetVersion.current = assetVersion;
    clearTimeout(assetSendTimer.current);
    assetSendTimer.current = setTimeout(() => {
      assetSendTimer.current = undefined;
      void send();
    }, ASSET_BATCH_MS);
  }, [assetVersion]);

  const sendPause = useEffectEvent(() =>
    channelRef.current?.send({ type: "pause", pause: shownPause }),
  );
  useEffect(() => {
    sendPause();
  }, [shownPause]);

  const sendPoll = useEffectEvent(() => channelRef.current?.send({ type: "poll", poll }));
  useEffect(() => {
    sendPoll();
  }, [poll]);

  const sendHighlight = useEffectEvent(() =>
    channelRef.current?.send({ type: "highlight", highlight }),
  );
  useEffect(() => {
    sendHighlight();
  }, [highlight]);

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
      if (ref.kind === "token") {
        sendOutcome(
          point
            ? (drags?.masterGrab(ref.id, point) ?? null)
            : (drags?.masterRelease(ref.id) ?? null),
        );
      }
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
    [relayMove, sendOutcome, drags],
  );

  useEffect(
    () => () => {
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
      }
      if (pointerFrame.current !== null) {
        cancelAnimationFrame(pointerFrame.current);
      }
      clearTimeout(assetSendTimer.current);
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
    shareEffect,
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
    highlight,
    setHighlight,
  };
}
