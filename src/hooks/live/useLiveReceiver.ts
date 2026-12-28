import type { TokenImage } from "@/hooks/tabletop/useTokenVariants";
import { audioReceiver } from "@/utils/live/audio";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { toDataUrl } from "@/utils/tabletop/editor/imageFiles";
import { parseScene } from "@/utils/tabletop/model/schema";
import type {
  DragDeniedMessage,
  DragMessage,
  LiveConnection,
  LiveImageKeys,
  LiveTarget,
  LiveView,
  MoveMessage,
  SnapshotMessage,
  TokenPatchMessage,
} from "@/types/live";
import type { Point } from "@/types/tabletop";
import { signTabletopAssets } from "@/api/live";
import { openLiveChannel, type LiveChannel } from "@/utils/live/channel";
import {
  INITIAL_IMAGE_STATE,
  nextImageState,
  playerRetryDelay,
  type ImageState,
} from "@/utils/live/imageRetry";
import { liveTokenImages, packedKeyOf, packedKeys, unpackImages } from "@/utils/live/projection";
import { downMessageSchema, LIVE_PROTOCOL } from "@/utils/live/protocol";
import { usePings, useSketches } from "@/hooks/live/usePings";

const PRESENCE_MS = 5_000;
const HELLO_MS = 2_000;

interface Identity {
  clientId: string;
  name: string;
}

interface TrackedImage {
  assetId: string | null;
  state: ImageState;
  inFlight: boolean;
  timer: ReturnType<typeof setTimeout> | undefined;
}

const imageByKey = new Map<string, string>();

async function download(url: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`download ${response.status}`);
  }
  return toDataUrl(await response.blob());
}

function extractImageKeys(message: SnapshotMessage): LiveImageKeys {
  const backgroundObj = message.scene.background;
  const background =
    backgroundObj && typeof backgroundObj === "object"
      ? packedKeyOf((backgroundObj as { imageDataUrl?: unknown }).imageDataUrl)
      : null;
  const tokens = new Map<string, string>();
  if (Array.isArray(message.scene.tokens)) {
    for (const item of message.scene.tokens) {
      if (item && typeof item === "object") {
        const entry = item as { id?: unknown; image?: { src?: unknown } | null };
        const key = packedKeyOf(entry.image?.src);
        if (typeof entry.id === "string" && key) {
          tokens.set(entry.id, key);
        }
      }
    }
  }
  const objects = new Map<string, string>();
  for (const [id, value] of Object.entries(message.objectImages)) {
    const key = packedKeyOf(value);
    if (key) {
      objects.set(id, key);
    }
  }
  return { background, tokens, objects };
}

function buildLiveView(
  message: SnapshotMessage,
  current: LiveView | null,
  pendingImages: ReadonlySet<string>,
  unavailableImages: ReadonlySet<string>,
): LiveView {
  const imageKeys = extractImageKeys(message);
  const imageOf = (key: string) => imageByKey.get(key);
  const rawObjectImages = unpackImages(message.objectImages, imageOf) as Record<string, string>;
  const unpackedScene = unpackImages(message.scene, imageOf);
  let scene = parseScene(unpackedScene);
  const sameScene = current !== null && current.scene.id === scene.id;

  if (
    imageKeys.background &&
    !imageByKey.has(imageKeys.background) &&
    !unavailableImages.has(imageKeys.background) &&
    sameScene &&
    current.scene.background.imageDataUrl
  ) {
    scene = {
      ...scene,
      background: {
        ...scene.background,
        imageDataUrl: current.scene.background.imageDataUrl,
      },
    };
  }

  const tokenImages = new Map<string, TokenImage>();
  for (const [id, image] of liveTokenImages(unpackedScene)) {
    const key = imageKeys.tokens.get(id);
    const waiting = key !== undefined && !imageByKey.has(key) && !unavailableImages.has(key);
    const shown = waiting && sameScene ? current.tokenImages.get(id) : image;
    if (shown && !shown.href.startsWith("live-image:")) {
      tokenImages.set(id, shown);
    }
  }

  const objectImages = new Map<string, string | null>();
  for (const [id, unpacked] of Object.entries(rawObjectImages)) {
    const key = imageKeys.objects.get(id);
    if (key && !imageByKey.has(key) && !unavailableImages.has(key)) {
      objectImages.set(id, current?.objectImages.get(id) ?? null);
    } else {
      objectImages.set(id, unpacked || null);
    }
  }

  return {
    revision: message.revision,
    title: message.title,
    sceneNumber: message.sceneNumber,
    scene,
    objectImages,
    tokenImages,
    initiative: message.initiative,
    camera: message.camera,
    ownTokensMovable: message.ownTokensMovable,
    pause: message.pause,
    ruler: current?.scene.id === scene.id ? current.ruler : null,
    clocks: message.clocks,
    resources: message.resources,
    poll: message.poll,
    highlight: message.highlight,
    playersDraw: message.playersDraw,
    soundtrack: message.soundtrack,
    display: message.display,
    pendingImages,
    unavailableImages,
    imageKeys,
  };
}

function withMove(view: LiveView, move: MoveMessage): LiveView {
  if (move.sceneId !== view.scene.id) {
    return view;
  }
  const at = { x: move.x, y: move.y };
  return {
    ...view,
    scene:
      move.kind === "token"
        ? {
            ...view.scene,
            tokens: view.scene.tokens.map((token) =>
              token.id === move.id ? { ...token, ...at } : token,
            ),
          }
        : {
            ...view.scene,
            objects: view.scene.objects.map((object) =>
              object.id === move.id ? { ...object, ...at } : object,
            ),
          },
  };
}

interface ReceiverOptions {
  onEffect?: (url: string, volume: number) => void;
  onForge?: () => void;
  onDragDenied?: (message: DragDeniedMessage) => void;
  onDragMove?: (dragId: string) => void;
}

export function useLiveReceiver(
  target: LiveTarget,
  identity: Identity,
  { onForge, onDragDenied, onDragMove, onEffect }: ReceiverOptions = {},
) {
  const [view, setView] = useState<LiveView | null>(null);
  const [receiveAudio] = useState(audioReceiver);
  const [musicStart, setMusicStart] = useState<number | null>(null);
  const [musicFile, setMusicFile] = useState<{ id: string; url: string } | null>(null);
  const [waiting, setWaiting] = useState<{ pause: string | null } | null>(null);
  const [connection, setConnection] = useState<LiveConnection>({ status: "local", retryAt: null });
  const [holds, setHolds] = useState<ReadonlyMap<string, string>>(() => new Map());
  const [roster, setRoster] = useState<readonly string[] | null>(null);
  const [outdated, setOutdated] = useState(false);
  const channelRef = useRef<LiveChannel | null>(null);
  const latest = useRef(0);
  const latestSnapshot = useRef<SnapshotMessage | null>(null);
  const tracked = useRef(new Map<string, TrackedImage>());
  const mountEpoch = useRef(0);
  const pendingCount = useRef(0);
  const pointerFrame = useRef<number | null>(null);
  const pendingPointer = useRef<Point | null>(null);
  const [pings, addPing] = usePings();
  const [sketches, addSketch] = useSketches();
  const sceneId = useRef<string | null>(null);

  useEffect(() => {
    sceneId.current = view?.scene.id ?? null;
  }, [view]);

  const sendUp = useCallback((message: unknown) => channelRef.current?.sendLossy(message), []);

  const greet = useEffectEvent(() =>
    sendUp({ type: "hello", clientId: identity.clientId, name: identity.name }),
  );
  const announce = useEffectEvent((leaving = false) =>
    sendUp({
      type: "presence",
      clientId: identity.clientId,
      name: identity.name,
      leaving,
      pendingImages: pendingCount.current,
    }),
  );

  const publishView = useEffectEvent(() => {
    const message = latestSnapshot.current;
    if (!message) {
      return;
    }
    const pending = new Set<string>();
    const unavailable = new Set<string>();
    for (const [key, entry] of tracked.current) {
      if (imageByKey.has(key)) {
        continue;
      }
      if (entry.state.status === "unavailable") {
        unavailable.add(key);
      } else {
        pending.add(key);
      }
    }
    const changed = pendingCount.current !== pending.size;
    pendingCount.current = pending.size;
    setView((current) => buildLiveView(message, current, pending, unavailable));
    if (changed) {
      announce();
    }
  });

  const fetchKeys = useEffectEvent((keysToFetch: string[]) => {
    const tabletopId = target.tabletopId;
    if (tabletopId === null) {
      return;
    }
    const activeTabletopId = tabletopId;
    async function run(keys: string[]) {
      const epoch = mountEpoch.current;
      const isCurrent = (key: string, entry: TrackedImage, assetId: string) =>
        epoch === mountEpoch.current &&
        tracked.current.get(key) === entry &&
        entry.assetId === assetId;
      const scheduleRetry = (key: string, entry: TrackedImage, assetId: string) => {
        if (!isCurrent(key, entry, assetId) || entry.state.status !== "loading") {
          return;
        }
        clearTimeout(entry.timer);
        const delay = playerRetryDelay(Math.max(0, entry.state.attempt - 1));
        entry.timer = setTimeout(() => {
          entry.timer = undefined;
          if (isCurrent(key, entry, assetId)) {
            void run([key]);
          }
        }, delay);
      };
      const batch: Array<{ key: string; assetId: string; entry: TrackedImage }> = [];
      for (const key of keys) {
        if (imageByKey.has(key)) {
          continue;
        }
        const entry = tracked.current.get(key);
        if (!entry || !entry.assetId || entry.state.status !== "loading" || entry.inFlight) {
          continue;
        }
        clearTimeout(entry.timer);
        entry.timer = undefined;
        entry.inFlight = true;
        batch.push({ key, assetId: entry.assetId, entry });
      }
      if (batch.length === 0) {
        return;
      }

      let signedAssets;
      try {
        const response = await signTabletopAssets(activeTabletopId, [
          ...new Set(batch.map((item) => item.assetId)),
        ]);
        signedAssets = response.assets;
      } catch {
        let updated = false;
        for (const { key, assetId, entry } of batch) {
          if (!isCurrent(key, entry, assetId)) {
            continue;
          }
          updated = true;
          entry.inFlight = false;
          entry.state = nextImageState(entry.state, "network-error");
          scheduleRetry(key, entry, assetId);
        }
        if (updated) {
          publishView();
        }
        return;
      }

      const urlById = new Map(
        signedAssets
          .filter((asset) => asset.url)
          .map((asset) => [asset.id.toLowerCase(), asset.url!]),
      );
      await Promise.all(
        batch.map(async ({ key, assetId, entry }) => {
          if (!isCurrent(key, entry, assetId)) {
            return;
          }
          const url = urlById.get(assetId.toLowerCase());
          if (!url) {
            entry.inFlight = false;
            entry.state = nextImageState(entry.state, "no-url");
            if (entry.state.status === "loading") {
              scheduleRetry(key, entry, assetId);
            }
            publishView();
            return;
          }
          try {
            const image = await download(url);
            if (!isCurrent(key, entry, assetId)) {
              return;
            }
            imageByKey.set(key, image);
            entry.inFlight = false;
            entry.state = nextImageState(entry.state, "ready");
            clearTimeout(entry.timer);
            entry.timer = undefined;
            publishView();
          } catch {
            if (!isCurrent(key, entry, assetId)) {
              return;
            }
            entry.inFlight = false;
            entry.state = nextImageState(entry.state, "network-error");
            scheduleRetry(key, entry, assetId);
            publishView();
          }
        }),
      );
    }
    void run(keysToFetch);
  });

  const apply = useEffectEvent((message: SnapshotMessage) => {
    if (message.revision <= latest.current) {
      return;
    }
    latest.current = message.revision;
    latestSnapshot.current = message;
    setWaiting(null);
    setHolds(new Map(Object.entries(message.holds)));
    setMusicStart(
      message.musicPosition === undefined ? null : performance.now() - message.musicPosition * 1000,
    );
    for (const [key, image] of Object.entries(message.images)) {
      imageByKey.set(key, image);
    }
    const keys = [...new Set([...packedKeys(message.scene), ...packedKeys(message.objectImages)])];
    const needed = new Set(keys);
    for (const [key, entry] of tracked.current) {
      if (!needed.has(key)) {
        clearTimeout(entry.timer);
        tracked.current.delete(key);
      }
    }
    const toFetch: string[] = [];
    for (const key of keys) {
      if (imageByKey.has(key)) {
        const previous = tracked.current.get(key);
        if (previous) {
          clearTimeout(previous.timer);
          tracked.current.delete(key);
        }
        continue;
      }
      const assetId = message.assets[key] ?? null;
      const existing = tracked.current.get(key);
      if (!existing) {
        tracked.current.set(key, {
          assetId,
          state: INITIAL_IMAGE_STATE,
          inFlight: false,
          timer: undefined,
        });
        if (assetId) {
          toFetch.push(key);
        }
      } else if (existing.assetId !== assetId || existing.state.status === "unavailable") {
        clearTimeout(existing.timer);
        tracked.current.set(key, {
          assetId,
          state: INITIAL_IMAGE_STATE,
          inFlight: false,
          timer: undefined,
        });
        if (assetId) {
          toFetch.push(key);
        }
      }
    }
    publishView();
    if (toFetch.length > 0) {
      void fetchKeys(toFetch);
    }
  });

  const [retries, setRetries] = useState(0);
  const retryImages = useCallback(() => setRetries((count) => count + 1), []);
  const retryMissing = useEffectEvent(() => {
    const missing = [...tracked.current].filter(
      ([, entry]) => entry.state.status === "unavailable",
    );
    missing.forEach(([, entry]) => {
      entry.state = INITIAL_IMAGE_STATE;
    });
    publishView();
    fetchKeys(missing.map(([key]) => key));
  });
  useEffect(() => {
    if (retries > 0) {
      retryMissing();
    }
  }, [retries]);

  const waitForMaster = useEffectEvent((pause: string | null) => {
    setWaiting({ pause });
    setHolds(new Map());
    if (pause === null) {
      latestSnapshot.current = null;
      setView(null);
    } else {
      setView((current) => current && { ...current, pause });
    }
  });

  const receive = useEffectEvent((data: unknown) => {
    const parsed = downMessageSchema.safeParse(data);
    if (!parsed.success) {
      return;
    }
    const message = parsed.data;
    if (message.type === "roster") {
      setRoster(message.users);
      return;
    }
    if (message.type === "music-position") {
      if (message.id === latestSnapshot.current?.soundtrack?.id) {
        setMusicStart(performance.now() - message.position * 1000);
      }
      return;
    }
    if (message.type === "audio") {
      const audio = receiveAudio(message);
      if (audio?.effect) onEffect?.(audio.url, audio.volume);
      else if (audio) setMusicFile(audio);
      return;
    }
    if (message.type === "snapshot" || message.type === "waiting") {
      if (message.protocol !== LIVE_PROTOCOL) {
        setOutdated(true);
        return;
      }
      setOutdated(false);
      if (message.type === "snapshot") {
        apply(message);
      } else {
        waitForMaster(message.pause);
      }
      return;
    }
    if (message.type === "hold") {
      setHolds((current) => {
        const next = new Map(current);
        if (message.name === null) {
          next.delete(message.tokenId);
        } else {
          next.set(message.tokenId, message.name);
        }
        return next;
      });
      return;
    }
    if (message.type === "drag-denied") {
      onDragDenied?.(message);
      return;
    }
    if (message.type === "move" && message.dragId) {
      onDragMove?.(message.dragId);
    }
    if (message.type === "forge") {
      onForge?.();
      return;
    }
    if (message.type === "ping" || message.type === "sketch") {
      if (message.sceneId !== sceneId.current) {
        return;
      }
      if (message.type === "ping") {
        addPing({ x: message.x, y: message.y });
      } else {
        addSketch({ points: message.points, color: message.color, size: message.size });
      }
      return;
    }
    if (
      message.type === "move" &&
      message.revision !== undefined &&
      message.revision < latest.current
    ) {
      return;
    }
    setView((current) => {
      if (!current) {
        return current;
      }
      switch (message.type) {
        case "camera":
          return { ...current, camera: message.camera };
        case "poll":
          return { ...current, poll: message.poll };
        case "highlight":
          return { ...current, highlight: message.highlight };
        case "ruler":
          return message.sceneId === current.scene.id
            ? { ...current, ruler: message.ruler }
            : current;
        case "move":
          return withMove(current, message);
      }
    });
  });

  useEffect(() => {
    const activeTracked = tracked.current;
    const channel = openLiveChannel({
      target,
      role: "player",
      onMessage: receive,
      onConnection: setConnection,
      onRemoteReady: greet,
    });
    channelRef.current = channel;
    greet();
    const presence = setInterval(() => announce(), PRESENCE_MS);
    return () => {
      announce(true);
      mountEpoch.current += 1;
      clearInterval(presence);
      activeTracked.forEach((entry) => clearTimeout(entry.timer));
      activeTracked.clear();
      latest.current = 0;
      latestSnapshot.current = null;
      pendingCount.current = 0;
      channel.close();
      channelRef.current = null;
    };
  }, [target]);

  const hasView = view !== null;
  useEffect(() => {
    if (hasView) {
      announce();
    }
  }, [hasView]);

  const answered = hasView || waiting !== null;
  useEffect(() => {
    if (answered) {
      return;
    }
    const timer = setInterval(() => greet(), HELLO_MS);
    return () => clearInterval(timer);
  }, [answered]);

  const retry = useCallback(() => channelRef.current?.retry(), []);

  const point = useCallback(
    (at: Point | null) => {
      pendingPointer.current = at;
      pointerFrame.current ??= requestAnimationFrame(() => {
        pointerFrame.current = null;
        sendUp({
          type: "pointer",
          clientId: identity.clientId,
          name: identity.name,
          point: pendingPointer.current,
        });
      });
    },
    [identity, sendUp],
  );

  const drag = useCallback(
    (phase: DragMessage["phase"], sceneId: string, tokenId: string, dragId: string, at: Point) =>
      sendUp({ type: "drag", phase, sceneId, tokenId, dragId, ...at }),
    [sendUp],
  );

  const patchToken = useCallback(
    (
      sceneId: string,
      tokenId: string,
      change: Omit<TokenPatchMessage, "type" | "sceneId" | "tokenId">,
    ) => sendUp({ type: "token-patch", sceneId, tokenId, ...change }),
    [sendUp],
  );

  const vote = useCallback(
    (pollId: string, option: number) =>
      sendUp({ type: "vote", clientId: identity.clientId, pollId, option }),
    [identity, sendUp],
  );

  const draw = useCallback(
    (sceneId: string, points: Point[], color: string) =>
      sendUp({ type: "draw-request", sceneId, points, color }),
    [sendUp],
  );

  return {
    view,
    musicFile,
    musicStart,
    waiting,
    connection,
    retry,
    holds,
    roster: connection.status === "online" ? roster : null,
    outdated,
    point,
    drag,
    patchToken,
    vote,
    draw,
    pings,
    sketches,
    retryImages,
  };
}
