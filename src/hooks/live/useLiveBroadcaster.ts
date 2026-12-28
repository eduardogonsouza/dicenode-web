import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { forgePath } from "@/api/forge";
import { useForge } from "@/hooks/forge/queries";
import { collectImages, imageKey } from "@/utils/tabletop/editor/images";
import { sendAudio } from "@/utils/live/audio";
import { soundtrackPosition } from "@/utils/tabletop/editor/audio";
import type { AudioLibraryItem } from "@/types/tabletop";
import { playerScene } from "@/utils/tabletop/model/document";
import { findEntity, type Sketch } from "@/utils/tabletop/stage/gestures";
import { viewRectOf } from "@/utils/tabletop/stage/viewport";
import { useLiveMark } from "@/utils/shell/liveTable";
import type { SheetLinks, Viewport } from "@/types/editor";
import type {
  DrawRequestMessage,
  LiveCamera,
  LiveConnection,
  LivePlayer,
  LivePoll,
  LivePointer,
  LiveRuler,
  LiveSettings,
  LiveTarget,
  TokenPatchMessage,
} from "@/types/live";
import type { EntityRef, Point, TabletopDocument } from "@/types/tabletop";
import { openLiveChannel, type LiveChannel } from "@/utils/live/channel";
import {
  heaviestPart,
  isShownToPlayers,
  packImages,
  playerPacket,
  presentPlayers,
  PRESENCE_TIMEOUT_MS,
  visibleWorld,
} from "@/utils/live/projection";
import { LIVE_PROTOCOL, upMessageSchema } from "@/utils/live/protocol";
import { useLiveTableState } from "@/hooks/live/useLiveTableState";
import type { DragArbiter, DragOutcome } from "@/hooks/live/usePlayerMovePreviews";

const PRUNE_MS = 5_000;
const SETTLE_MS = 80;
const EDIT_BATCH_MS = 60;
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
  const [settings, update] = useLiveTableState(target.scope);
  const { pause, poll, highlight } = settings;
  const votes = useMemo(() => new Map(settings.votes), [settings.votes]);
  const setHighlight = useCallback(
    (documentId: string | null) => update(() => ({ highlight: documentId })),
    [update],
  );
  const [connection, setConnection] = useState<LiveConnection>({ status: "local", retryAt: null });
  const { status } = connection;
  const [oversized, setOversized] = useState<string | null>(null);
  const [players, setPlayers] = useState<LivePlayer[]>([]);
  const [pointers, setPointers] = useState<ReadonlyMap<string, LivePointer>>(new Map());
  const [greetings, setGreetings] = useState(0);
  const onAir = document.shownToPlayers && pause === null;
  useLiveMark(leading && document.shownToPlayers ? target.tabletopId : null);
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
  const onAirRef = useRef(onAir);
  const sentAudio = useRef<string | null>(null);
  const sentImages = useRef(new Set<string>());
  const build = useRef(0);
  const pendingMoves = useRef(new Map<string, { ref: EntityRef; point: Point; dragId?: string }>());
  const settleTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const frame = useRef<number | null>(null);
  const pendingPointers = useRef(new Map<string, LivePointer | null>());
  const pointerFrame = useRef<number | null>(null);
  const assetSendTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const editSendTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastAssetVersion = useRef(assetVersion);

  const sendOnAir = useCallback((message: unknown) => {
    if (onAirRef.current) {
      channelRef.current?.sendLossy(message);
    }
  }, []);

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

  const relayMove = useCallback(
    (ref: EntityRef, point: Point, dragId?: string) => {
      pendingMoves.current.set(`${ref.kind}:${ref.id}`, { ref, point, dragId });
      frame.current ??= requestAnimationFrame(() => {
        frame.current = null;
        const sceneNow = playerScene(documentRef.current);
        for (const move of pendingMoves.current.values()) {
          sendOnAir({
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
    },
    [sendOnAir],
  );

  const sendOutcome = useCallback(
    (outcome: DragOutcome | null) => {
      if (!outcome) {
        return;
      }
      const { tokenId, move, hold, denied } = outcome;
      if (denied) {
        sendOnAir({ type: "drag-denied", tokenId, ...denied });
      }
      if (hold !== undefined) {
        sendOnAir({ type: "hold", tokenId, name: hold });
      }
      if (move) {
        relayMove({ kind: "token", id: tokenId }, { x: move.x, y: move.y }, move.dragId);
      }
    },
    [relayMove, sendOnAir],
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
        update((current) => ({
          votes: [...new Map(current.votes).set(from ?? message.clientId, message.option)],
        }));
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
      onConnection: setConnection,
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
        sendOnAir({ type: "music-position", id: musicId, position });
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [musicId, leading, sendOnAir]);

  useEffect(() => {
    const channel = channelRef.current;
    const delivery = [musicId, blobId, greetings, leading, target.scope, status].join(" ");
    if (!channel || !musicId || !blobId || !onAir || sentAudio.current === delivery) return;
    const controller = new AbortController();
    void sendAudio(
      channel,
      { id: musicId, url: null, volume: 1, loop: true },
      blobId,
      false,
      controller.signal,
    ).then(() => {
      if (!controller.signal.aborted) {
        sentAudio.current = delivery;
      }
    });
    return () => controller.abort();
  }, [musicId, blobId, greetings, leading, target, status, onAir]);

  function shareEffect(item: AudioLibraryItem) {
    const channel = channelRef.current;
    if (onAir && settings.playerSound && channel) {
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
    if (!onAir) {
      channelRef.current?.sendLossy({
        type: "waiting",
        protocol: LIVE_PROTOCOL,
        pause: document.shownToPlayers ? pause : null,
      });
      return;
    }
    const raw = playerPacket(document, {
      sheets: links.sheets,
      resource: links.resource,
      conditionName: (id) => links.catalog.findCondition(id)?.name ?? id,
      settings,
      camera,
      poll,
      highlight,
    });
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
    revision.current = Math.max(revision.current + 1, Date.now());
    const message = {
      ...packed,
      type: "snapshot",
      protocol: LIVE_PROTOCOL,
      revision: revision.current,
      images: fresh,
      assets: {},
      holds: drags?.holderNames() ?? {},
      musicPosition: musicId ? soundtrackPosition(musicId) : undefined,
    };
    const result = channelRef.current.send(message, { ...message, images: {}, assets });
    setOversized(result === "too-big" ? heaviestPart(packed.scene) : null);
  });

  const sendNow = useEffectEvent(() => {
    clearTimeout(assetSendTimer.current);
    clearTimeout(editSendTimer.current);
    assetSendTimer.current = undefined;
    editSendTimer.current = undefined;
    void send();
  });

  const sendSoon = useEffectEvent(() => {
    if (onAir) {
      editSendTimer.current ??= setTimeout(() => sendNow(), EDIT_BATCH_MS);
    }
  });

  useEffect(() => {
    sendSoon();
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
    links.sheets,
    links.catalog,
    links.resource,
  ]);

  useEffect(() => {
    onAirRef.current = onAir;
    sendNow();
  }, [onAir, document.shownToPlayers, pause, greetings, status, leading]);

  useEffect(() => {
    if (assetVersion === lastAssetVersion.current) {
      return;
    }
    lastAssetVersion.current = assetVersion;
    clearTimeout(assetSendTimer.current);
    if (onAirRef.current) {
      assetSendTimer.current = setTimeout(() => sendNow(), ASSET_BATCH_MS);
    }
  }, [assetVersion]);

  const sendPoll = useEffectEvent(() => sendOnAir({ type: "poll", poll }));
  useEffect(() => {
    sendPoll();
  }, [poll]);

  const sendHighlight = useEffectEvent(() => {
    if (document.shownToPlayers) {
      channelRef.current?.sendLossy({ type: "highlight", highlight });
    }
  });
  useEffect(() => {
    sendHighlight();
  }, [highlight]);

  const openPoll = useCallback(
    (next: LivePoll | null) => update(() => ({ poll: next, votes: [] })),
    [update],
  );

  const cameraKey = camera ? `${camera.x} ${camera.y} ${camera.width} ${camera.height}` : "";
  const sendCamera = useEffectEvent(() => sendOnAir({ type: "camera", camera }));
  useEffect(() => {
    sendCamera();
  }, [cameraKey]);

  useEffect(() => {
    documentRef.current = document;
  }, [document]);

  const preview = useCallback(
    (sceneId: string, ref: EntityRef, point: Point | null) => {
      const live = playerScene(documentRef.current);
      if (sceneId !== live.id || (point && !isShownToPlayers(live, ref, point))) {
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
            if (settled && isShownToPlayers(sceneNow, ref)) {
              sendOnAir({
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
    [relayMove, sendOnAir, sendOutcome, drags],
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
      clearTimeout(editSendTimer.current);
      editSendTimer.current = undefined;
      settleTimers.current.forEach((timer) => clearTimeout(timer));
    },
    [],
  );

  const announceForge = useCallback(() => channelRef.current?.sendLossy({ type: "forge" }), []);

  const ping = useCallback(
    (point: Point) =>
      sendOnAir({
        type: "ping",
        sceneId: playerScene(documentRef.current).id,
        x: point.x,
        y: point.y,
      }),
    [sendOnAir],
  );

  const sketch = useCallback(
    ({ points, color, size }: Sketch) =>
      sendOnAir({
        type: "sketch",
        sceneId: playerScene(documentRef.current).id,
        points,
        color,
        size,
      }),
    [sendOnAir],
  );

  const pendingRuler = useRef<LiveRuler | null>(null);
  const rulerFrame = useRef<number | null>(null);
  const ruler = useCallback(
    (shown: LiveRuler | null) => {
      pendingRuler.current = shown;
      rulerFrame.current ??= requestAnimationFrame(() => {
        rulerFrame.current = null;
        sendOnAir({
          type: "ruler",
          sceneId: playerScene(documentRef.current).id,
          ruler: pendingRuler.current,
        });
      });
    },
    [sendOnAir],
  );

  const updateSettings = useCallback(
    (patch: Partial<LiveSettings>) => update(() => patch),
    [update],
  );
  const setPause = useCallback((text: string | null) => update(() => ({ pause: text })), [update]);
  const retry = useCallback(() => channelRef.current?.retry(), []);

  return {
    connection,
    retry,
    oversized: onAir ? oversized : null,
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
