import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { toDataUrl } from "@/utils/tabletop/editor/imageFiles";
import { parseScene } from "@/utils/tabletop/model/schema";
import type {
  LiveStatus,
  LiveTarget,
  LiveView,
  MoveMessage,
  SnapshotMessage,
  TokenPatchMessage,
} from "@/types/live";
import type { Point } from "@/types/tabletop";
import { signTabletopAssets } from "@/api/live";
import { openLiveChannel, type LiveChannel } from "@/utils/live/channel";
import { packedKeys, unpackImages } from "@/utils/live/projection";
import { downMessageSchema } from "@/utils/live/protocol";
import { usePings, useSketches } from "./usePings";

const PRESENCE_MS = 5_000;
const HELLO_MS = 2_000;

interface Identity {
  clientId: string;
  name: string;
}

const imageByKey = new Map<string, string>();

async function download(url: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`download ${response.status}`);
  }
  return toDataUrl(await response.blob());
}

async function resolveAssets(
  tabletopId: string | null,
  assets: Record<string, string>,
  keys: string[],
) {
  const missing = keys.filter((key) => !imageByKey.has(key) && assets[key]);
  if (tabletopId === null || missing.length === 0) {
    return;
  }
  const { assets: signed } = await signTabletopAssets(
    tabletopId,
    missing.flatMap((key) => assets[key] ?? []),
  );
  const urlById = new Map(signed.map((asset) => [asset.id.toLowerCase(), asset.url]));
  await Promise.all(
    missing.map(async (key) => {
      const url = urlById.get((assets[key] ?? "").toLowerCase());
      const image = url ? await download(url).catch(() => null) : null;
      if (image) {
        imageByKey.set(key, image);
      }
    }),
  );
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
  onForge?: () => void;
}

export function useLiveReceiver(
  target: LiveTarget,
  identity: Identity,
  { onForge }: ReceiverOptions = {},
) {
  const [view, setView] = useState<LiveView | null>(null);
  const [status, setStatus] = useState<LiveStatus>("local");
  const channelRef = useRef<LiveChannel | null>(null);
  const latest = useRef(0);
  const pointerFrame = useRef<number | null>(null);
  const pendingPointer = useRef<Point | null>(null);
  const [pings, addPing] = usePings();
  const [sketches, addSketch] = useSketches();
  const sceneId = useRef<string | null>(null);

  useEffect(() => {
    sceneId.current = view?.scene.id ?? null;
  }, [view]);

  const apply = useEffectEvent(async (message: SnapshotMessage) => {
    if (message.revision <= latest.current) {
      return;
    }
    latest.current = message.revision;
    for (const [key, image] of Object.entries(message.images)) {
      imageByKey.set(key, image);
    }
    const keys = [...packedKeys(message.scene), ...packedKeys(message.objectImages)];
    await resolveAssets(target.tabletopId, message.assets, keys).catch(() => undefined);
    if (message.revision !== latest.current) {
      return;
    }
    const imageOf = (key: string) => imageByKey.get(key);
    const objectImages = unpackImages(message.objectImages, imageOf) as Record<string, string>;
    const scene = parseScene(unpackImages(message.scene, imageOf));
    setView((current) => ({
      revision: message.revision,
      title: message.title,
      sceneNumber: message.sceneNumber,
      scene,
      objectImages: new Map(Object.entries(objectImages).map(([id, image]) => [id, image || null])),
      initiative: message.initiative,
      camera: message.camera,
      ownTokensMovable: message.ownTokensMovable,
      pause: message.pause,
      ruler: current?.scene.id === scene.id ? current.ruler : null,
      clocks: message.clocks,
      resources: message.resources,
      poll: message.poll,
      playersDraw: message.playersDraw,
      soundtrack: message.soundtrack,
      display: message.display,
    }));
  });

  const receive = useEffectEvent((data: unknown) => {
    const parsed = downMessageSchema.safeParse(data);
    if (!parsed.success) {
      return;
    }
    const message = parsed.data;
    if (message.type === "snapshot") {
      void apply(message);
      return;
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
        case "pause":
          return { ...current, pause: message.pause };
        case "poll":
          return { ...current, poll: message.poll };
        case "ruler":
          return message.sceneId === current.scene.id
            ? { ...current, ruler: message.ruler }
            : current;
        case "move":
          return withMove(current, message);
      }
    });
  });

  const sendUp = useCallback((message: unknown) => channelRef.current?.send(message), []);

  const greet = useEffectEvent(() =>
    sendUp({ type: "hello", clientId: identity.clientId, name: identity.name }),
  );
  const announce = useEffectEvent((leaving = false) =>
    sendUp({ type: "presence", clientId: identity.clientId, name: identity.name, leaving }),
  );

  useEffect(() => {
    const channel = openLiveChannel({
      target,
      role: "player",
      onMessage: receive,
      onStatus: setStatus,
      onRemoteReady: greet,
    });
    channelRef.current = channel;
    greet();
    const presence = setInterval(() => announce(), PRESENCE_MS);
    return () => {
      announce(true);
      clearInterval(presence);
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

  useEffect(() => {
    if (view) {
      return;
    }
    const timer = setInterval(() => greet(), HELLO_MS);
    return () => clearInterval(timer);
  }, [view]);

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

  const requestMove = useCallback(
    (sceneId: string, tokenId: string, at: Point, final: boolean) =>
      sendUp({ type: "move-request", sceneId, tokenId, ...at, final }),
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

  return { view, status, point, requestMove, patchToken, vote, draw, pings, sketches };
}
