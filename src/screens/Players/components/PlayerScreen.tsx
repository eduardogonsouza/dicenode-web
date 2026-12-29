import { PlayerTurns } from "@/screens/Players/components/PlayerTurns";
import { Popover } from "@base-ui/react/popover";
import { Range, SwitchRow } from "@/components/PaperControls";
import { readStored, writeStored } from "@/utils/storage";
import { z } from "zod";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ElementType,
} from "react";
import { toast } from "sonner";
import { createId } from "@/utils/id";
import { HOLD_TIMEOUT_MS, isOwnEcho } from "@/hooks/live/usePlayerMovePreviews";
import { PlayerBar } from "@/screens/Players/components/PlayerBar";
import { WaitingPeople, WaitingRoom, WaitingText } from "@/screens/Players/components/WaitingRoom";
import type { SheetSearch } from "@/screens/Players/components/SheetSearch";
import { RetryConnection } from "@/components/RetryConnection";
import { ZoomControls } from "@/components/ZoomControls";
import { useTurnCall } from "@/hooks/live/useTurnCall";
import { cameraCenter, centerCamera, keepOnMap, zoomCamera } from "@/utils/tabletop/stage/viewport";
import { SceneCanvas } from "@/components/SceneCanvas";
import { PingMarks } from "@/components/PingMarks";
import { SketchMarks } from "@/components/SketchMarks";
import { Measure } from "@/components/DraftLayer";
import type { Campaign } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";
import { ClockFace } from "@/components/ClockFace";
import { polylinePoints } from "@/utils/tabletop/stage/shapes";
import { waxColors } from "@/utils/tabletop/stage/canvasTheme";
import { PLAYER_STROKE_SIZE } from "@/utils/live/projection";
import type {
  DragDeniedMessage,
  LiveCamera,
  LiveImageStatus,
  LivePoll,
  LiveStatus,
  LiveTarget,
  LiveView,
} from "@/types/live";
import type { Point, TabletopScene, TokenEntity } from "@/types/tabletop";
import { HandSheet } from "@/screens/Players/components/HandSheet";
import { useLiveReceiver } from "@/hooks/live/useLiveReceiver";
import { PageTitle } from "@/components/PageHeader";
import { Link, useLocation } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { TextButton, textButtonClass } from "@/components/TextButton";
import { useWakeLock } from "@/hooks/browser";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/utils/tabletop/model/limits";
import { clamp } from "@/utils/schema";
import {
  IconAdjustmentsHorizontal,
  IconArrowLeft,
  IconFocusCentered,
  IconLoader2,
  IconMaximize,
  IconMinimize,
  IconPencil,
  IconPhotoOff,
  IconVolume,
  IconVolumeOff,
} from "@tabler/icons-react";
import { usePlayerSound, usePlayerSoundInbox } from "@/hooks/live/usePlayerSound";
import { useSoundBlockedNotice } from "@/hooks/useSoundBlockedNotice";
import { Equalizer } from "@/components/SoundParts";
import { YoutubeScreens } from "@/components/YoutubeScreens";
import { TokenCard } from "@/screens/Players/components/TokenCard";
import { HandDrawer } from "@/screens/Players/components/HandDrawer";
import { usePlayerGestures } from "@/screens/Players/components/usePlayerGestures";
import { ForgeHighlight } from "@/screens/Players/components/ForgeHighlight";
import { useRefreshForge } from "@/hooks/forge/queries";
import { PanelNote } from "@/components/PanelText";
interface PlayerScreenProps {
  target: LiveTarget;
  userId: string | null;
  name: string;
  characters?: CharacterRecord[];
  search?: SheetSearch;
  campaign?: Pick<Campaign, "id" | "name" | "coverUrl">;
  exitTo?: string;
}
const LOCAL_WAITING =
  "Esta tela só recebe a mesa rápida aberta neste mesmo navegador. Na mesa, abra o painel Jogadores veem e clique em Abrir a tela dos jogadores.";
const SESSION_WAITING = "A sessão começa quando o mestre abrir a cena.";
const NO_SEARCH: SheetSearch = { state: "done", retry: () => undefined };
interface SheetChoice {
  search: SheetSearch;
  characters: CharacterRecord[];
  characterId: string | undefined;
  onChoose: (id: string) => void;
}
interface Held {
  tokenId: string;
  at: Point;
  dragId: string;
  dropped: boolean;
}
const OUTDATED = "Atualize a página para continuar na mesa.";
const HOLD_KEEPALIVE_MS = 2_000;
function deniedText(message: DragDeniedMessage) {
  if (message.reason === "held") {
    return `${message.name ?? "Outra pessoa"} está movendo este token`;
  }
  return message.reason === "preempted"
    ? "O mestre pegou este token"
    : "O mestre travou este token";
}
const PLAYER_PEN_COLOR = waxColors[4].value;
const STATUS_TEXT: Partial<Record<LiveStatus, string>> = {
  connecting: "Conectando à mesa…",
  offline: "Sem conexão com a mesa.",
  unauthorized: "Sua sessão expirou. Entre de novo para ver a mesa.",
  denied: "Você não tem mais acesso a esta mesa, ou ela foi apagada. Fale com o mestre.",
};
function cameraOf(
  view: LiveView,
  scene: TabletopScene,
  userId: string | null,
  aspect: number,
): LiveCamera {
  const current = view.initiative?.combatants.find(
    (entry) => entry.id === view.initiative?.currentId,
  );
  const focus =
    scene.tokens.find((token) => token.id === current?.tokenId) ??
    scene.tokens.find((token) => userId !== null && token.ownerId === userId) ??
    null;
  return aspect > 0 && aspect < 1
    ? narrowFraming(view.camera, aspect, focus)
    : (view.camera ?? WHOLE_MAP);
}
function framing(camera: LiveCamera) {
  return `${camera.x} ${camera.y} ${camera.width} ${camera.height}`;
}
function moveToken(scene: TabletopScene, held: Held | null): TabletopScene {
  if (!held) {
    return scene;
  }
  return {
    ...scene,
    tokens: scene.tokens.map((token) =>
      token.id === held.tokenId
        ? {
            ...token,
            ...held.at,
          }
        : token,
    ),
  };
}
function ownTurn({ initiative, scene }: LiveView, userId: string | null): string | null {
  const current = initiative?.combatants.find((entry) => entry.id === initiative.currentId);
  const owner = scene.tokens.find((token) => token.id === current?.tokenId)?.ownerId;
  return current && userId !== null && owner === userId
    ? `${initiative?.round}:${current.id}`
    : null;
}
function ownTokens(scene: TabletopScene | null | undefined, userId: string | null) {
  return scene?.tokens.filter((token) => userId !== null && token.ownerId === userId) ?? [];
}
function HandCard({
  view,
  userId,
  status,
  sheets,
  onOpenToken,
}: {
  view: LiveView | null;
  userId: string;
  status: LiveStatus;
  sheets: SheetChoice;
  onOpenToken: (tokenId: string) => void;
}) {
  const mine = ownTokens(view?.scene, userId);
  return (
    <aside className="grid" aria-label="Minha ficha">
      <HandSheet {...sheets} />
      {view && (
        <section className="grid gap-1 mt-3.5" aria-label="Seu token">
          <h3 className="m-0 [font:600_var(--text-xs)/24px_var(--font-sans)] border-b border-line">
            Seu token
          </h3>
          {mine.length === 0 ? (
            <PanelNote>O mestre ainda não te deu um token nesta cena.</PanelNote>
          ) : (
            <ul className="grid m-0 p-0 list-none [&_li]:grid [&_li]:py-1 [&_li]:border-b [&_li]:border-line [&_b]:[font:800_var(--text-md)/1.4_var(--font-sans)] [&_span]:m-0 [&_span]:[font:400_var(--text-sm)/1.5_var(--font-sans)] [&_span]:text-muted">
              {mine.map((token) => (
                <li key={token.id}>
                  <button
                    type="button"
                    className="justify-self-start min-h-11 wrap-anywhere p-0 [font:800_var(--text-lg)/1.4_var(--font-sans)] text-text text-left underline decoration-1 underline-offset-[3px] bg-transparent border-none cursor-pointer focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
                    onClick={() => onOpenToken(token.id)}
                  >
                    {token.name}
                  </button>
                  <span>
                    {!view.ownTokensMovable
                      ? "O mestre travou os tokens dos jogadores agora."
                      : token.locked
                        ? "Travado pelo mestre: toque no nome para ver e mudar a vida."
                        : "Arraste no mapa para mover, ou toque no nome para ver e mudar a vida."}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {view && (
        <p className="mt-3.5 mx-0 mb-0 [font:400_var(--text-sm)/1.5_var(--font-sans)] text-muted">
          {view.title} · {view.sceneNumber} {view.scene.name}
        </p>
      )}
      {STATUS_TEXT[status] && <PanelNote>{STATUS_TEXT[status]}</PanelNote>}
    </aside>
  );
}
const WHOLE_MAP: LiveCamera = {
  x: 0,
  y: 0,
  width: WORLD_WIDTH,
  height: WORLD_HEIGHT,
};
function narrowFraming(camera: LiveCamera | null, aspect: number, focus: Point | null): LiveCamera {
  const base = camera ?? WHOLE_MAP;
  if (aspect <= 0 || base.width / base.height <= aspect) {
    return base;
  }
  const width = base.height * aspect;
  const center = focus
    ? clamp(focus.x, base.x + width / 2, base.x + base.width - width / 2)
    : base.x + base.width / 2;
  return {
    x: center - width / 2,
    y: base.y,
    width,
    height: base.height,
  };
}
function PollCard({
  poll,
  onVote,
}: {
  poll: LivePoll;
  onVote: (pollId: string, option: number) => void;
}) {
  const [chosen, setChosen] = useState<number | null>(null);
  return (
    <section
      className="absolute z-2 bottom-[18px] left-1/2 grid gap-2.5 w-[min(420px,calc(100%-36px))] max-h-[calc(100%-84px)] overflow-y-auto overscroll-contain wrap-anywhere border border-line-strong rounded-lg py-3.5 px-4 text-text bg-surface shadow-md -translate-x-1/2 [&_h2]:m-0 [&_h2]:[font:800_var(--text-touch)/1.25_var(--font-sans)] [&_h2]:text-balance [&_p]:m-0 [&_p]:[font:400_var(--text-sm)/1.4_var(--font-sans)]"
      aria-label="Votação"
    >
      <h2>{poll.question || "Votação"}</h2>
      <div className="flex flex-wrap gap-2">
        {poll.options.map((option, index) => (
          <button
            key={option}
            type="button"
            className="max-w-full min-h-11 py-2 px-3.5 wrap-anywhere [font:600_var(--text-xs)/1.3_var(--font-sans)] text-text bg-transparent border border-line-strong rounded-md cursor-pointer aria-pressed:bg-brand-soft aria-pressed:border-brand"
            aria-pressed={chosen === index}
            onClick={() => {
              setChosen(index);
              onVote(poll.id, index);
            }}
          >
            {option}
          </button>
        ))}
      </div>
      {chosen !== null && (
        <p role="status">Voto enviado. Dá para trocar até o mestre encerrar a votação.</p>
      )}
    </section>
  );
}

function subscribe(onChange: () => void) {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
}
function FullscreenButton() {
  const full = useSyncExternalStore(
    subscribe,
    () => document.fullscreenElement !== null,
    () => false,
  );
  if (!document.fullscreenEnabled) {
    return null;
  }
  const toggle = () =>
    void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(
      () => toast.error("Não deu para abrir ou fechar a tela cheia."),
    );
  return (
    <button
      type="button"
      className="absolute z-3 top-2.5 right-2.5 grid place-items-center max-[900px]:size-11 min-[900px]:pointer-coarse:size-11 min-[900px]:not-pointer-coarse:size-9 p-0 text-muted bg-bg/88 border border-line rounded-md opacity-70 [transition:opacity_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] focus-visible:text-text focus-visible:opacity-100 hover:not-focus-visible:text-text hover:not-focus-visible:opacity-100 hover:bg-bg hover:border-muted [&_svg]:size-[18px]"
      aria-label={full ? "Sair da tela cheia" : "Tela cheia"}
      onClick={toggle}
    >
      {full ? <IconMinimize aria-hidden="true" /> : <IconMaximize aria-hidden="true" />}
    </button>
  );
}
const PLAYER_CHANNELS = {
  music: "Música",
  ambient: "Ambiente",
  effects: "Efeitos",
  voices: "Vozes",
} as const;

function usePlayerVolume(userId: string | null, channel: keyof typeof PLAYER_CHANNELS) {
  const key = `dicenode-player-${channel}:${userId ?? "guest"}`;
  const [value, onChange] = useState(() => readStored(key, z.int().min(0).max(100)) ?? 100);
  return {
    label: PLAYER_CHANNELS[channel],
    value,
    onChange,
    onCommit: (next: number) => writeStored(key, next),
  };
}

interface ScreenToolProps extends ComponentProps<"button"> {
  as?: ElementType;
  to?: string;
}

function ScreenTool({ as: Box = "button", className, ...props }: ScreenToolProps) {
  return (
    <Box
      className={[
        "flex-none pointer-events-auto inline-flex items-center gap-2 max-[900px]:justify-center max-[900px]:min-w-11 max-[900px]:min-h-11 max-[900px]:p-0 max-[900px]:not-data-follow:[&_span]:sr-only data-follow:px-3 min-[900px]:not-pointer-coarse:min-h-9 min-[900px]:pointer-coarse:min-h-11 min-[900px]:py-0 min-[900px]:px-3 [font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-bg/88 border border-line rounded-md cursor-pointer justify-self-center no-underline not-data-follow:aria-pressed:bg-brand-soft not-data-follow:aria-pressed:border-brand [&_svg]:size-[18px] [&_svg]:text-brand-ink data-follow:bg-brand data-follow:text-on-brand data-follow:border-transparent data-follow:[&_svg]:text-current",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export function PlayerScreen({
  target,
  userId,
  name,
  characters = [],
  search = NO_SEARCH,
  campaign,
  exitTo,
}: PlayerScreenProps) {
  const exit = exitTo && (
    <ScreenTool as={Link} to={exitTo} title="Sair da mesa">
      <IconArrowLeft aria-hidden="true" />
      <span>Sair da mesa</span>
    </ScreenTool>
  );
  const [clientId] = useState(() => crypto.randomUUID());
  const identity = useMemo(
    () => ({
      clientId,
      name,
    }),
    [clientId, name],
  );
  const refreshForge = useRefreshForge();
  const soundInbox = usePlayerSoundInbox();
  const [held, setHeld] = useState<Held | null>(null);
  const heldRef = useRef<Held | null>(null);
  const hold = useCallback((next: Held | null) => {
    heldRef.current = next;
    setHeld(next);
  }, []);
  const blockedRef = useRef<string | null>(null);
  const {
    view,
    waiting: masterWaits,
    sendUp,
    reportSound,
    connection,
    retry,
    holds,
    outdated,
    point,
    drag,
    patchToken,
    vote,
    draw,
    pings,
    sketches,
    retryImages,
    roster,
  } = useLiveReceiver(target, identity, {
    onForge: () => void refreshForge(),
    onSound: (message) => soundInbox.receive(message),
    onDragDenied: (message) => {
      if (message.dragId !== heldRef.current?.dragId) return;
      blockedRef.current = message.tokenId;
      hold(null);
      toast(deniedText(message));
    },
    onDragMove: (dragId) => {
      const current = heldRef.current;
      if (current?.dropped && isOwnEcho(dragId, current.dragId)) hold(null);
    },
  });
  const { status } = connection;
  const [penOn, setPenOn] = useState(false);
  const [penPoints, setPenPoints] = useState<Point[] | null>(null);
  const canDraw = Boolean(view?.playersDraw) && userId !== null;
  const drawing = penOn && canDraw && !view?.pause;
  const musicVolume = usePlayerVolume(userId, "music");
  const ambientVolume = usePlayerVolume(userId, "ambient");
  const effectsVolume = usePlayerVolume(userId, "effects");
  const voicesVolume = usePlayerVolume(userId, "voices");
  const sound = usePlayerSound(soundInbox, {
    clientId,
    tabletopId: target.tabletopId,
    connected: status === "online" || status === "local",
    volumes: {
      music: musicVolume.value / 100,
      ambient: ambientVolume.value / 100,
      sfx: effectsVolume.value / 100,
      voice: voicesVolume.value / 100,
      narration: voicesVolume.value / 100,
    },
    sendUp,
    reportSound,
  });
  const { soundOn } = sound;
  useSoundBlockedNotice(sound.blocked);
  const myTurn = view && !view.pause ? ownTurn(view, userId) : null;
  const turnCall = useTurnCall(myTurn, soundOn ? effectsVolume.value / 100 : 0);
  const pageTitle = turnCall.calling ? "Sua vez" : "Tela dos jogadores";
  const [expanded, setExpanded] = useState(false);
  const location = useLocation();
  useWakeLock(status === "online" || status === "local");
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [aspect, setAspect] = useState(0);
  const stageRef = useCallback((node: HTMLDivElement | null) => {
    if (!node) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.height > 0) {
        setAspect(entry.contentRect.width / entry.contentRect.height);
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ownCamera, setOwnCamera] = useState<LiveCamera | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const scene = useMemo(() => (view ? moveToken(view.scene, held) : null), [view, held]);
  const gliding = useMemo(
    () => new Set(scene?.tokens.flatMap((token) => (token.id === held?.tokenId ? [] : [token.id]))),
    [scene, held?.tokenId],
  );
  const heldDropped = held?.dropped ? held.dragId : null;
  useEffect(() => {
    if (!heldDropped) return;
    const timer = setTimeout(() => {
      if (heldRef.current?.dragId === heldDropped) hold(null);
    }, HOLD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [heldDropped, hold]);
  const holding = held && !held.dropped ? held.dragId : null;
  const keepHolding = useEffectEvent(() => {
    const current = heldRef.current;
    if (current && !current.dropped && scene) {
      drag("move", scene.id, current.tokenId, current.dragId, current.at);
    }
  });
  useEffect(() => {
    if (holding === null) return;
    const timer = setInterval(() => keepHolding(), HOLD_KEEPALIVE_MS);
    return () => clearInterval(timer);
  }, [holding]);
  const shownSceneId = scene?.id;
  useEffect(
    () => () => {
      heldRef.current = null;
      blockedRef.current = null;
    },
    [shownSceneId],
  );
  const mapImageStatus: LiveImageStatus | null = useMemo(() => {
    const key = view?.imageKeys.background;
    if (!view || !key) {
      return null;
    }
    if (view.pendingImages.has(key)) {
      return "loading";
    }
    if (view.unavailableImages.has(key)) {
      return "unavailable";
    }
    return null;
  }, [view]);
  const missingImage = mapImageStatus !== null || (view?.unavailableImages.size ?? 0) > 0;
  const tokenImageStatus = useMemo(() => {
    if (!view || (view.pendingImages.size === 0 && view.unavailableImages.size === 0)) {
      return undefined;
    }
    const map = new Map<string, LiveImageStatus>();
    for (const [tokenId, key] of view.imageKeys.tokens) {
      if (view.pendingImages.has(key)) {
        map.set(tokenId, "loading");
      } else if (view.unavailableImages.has(key)) {
        map.set(tokenId, "unavailable");
      }
    }
    return map.size > 0 ? map : undefined;
  }, [view]);
  const objectImageStatus = useMemo(() => {
    if (!view || (view.pendingImages.size === 0 && view.unavailableImages.size === 0)) {
      return undefined;
    }
    const map = new Map<string, LiveImageStatus>();
    for (const [objectId, key] of view.imageKeys.objects) {
      if (view.pendingImages.has(key)) {
        map.set(objectId, "loading");
      } else if (view.unavailableImages.has(key)) {
        map.set(objectId, "unavailable");
      }
    }
    return map.size > 0 ? map : undefined;
  }, [view]);
  const [dragCamera, setDragCamera] = useState<LiveCamera | null>(null);
  const [cameraScene, setCameraScene] = useState(scene?.id);
  if (cameraScene !== scene?.id) {
    setCameraScene(scene?.id);
    setOwnCamera(null);
    setDragCamera(null);
    setHeld(null);
    setSelectedId(null);
    setPenPoints(null);
    setPenOn(false);
  }
  useEffect(() => {
    if (!selectedId || expanded) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) setSelectedId(null);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [selectedId, expanded]);
  const camera =
    ownCamera ?? dragCamera ?? (view ? cameraOf(view, view.scene, userId, aspect) : WHOLE_MAP);
  const controls = (token: TokenEntity) => userId !== null && token.ownerId === userId;
  const gestures = usePlayerGestures({
    svgRef,
    active: view !== null && !view.pause,
    tokens: scene?.tokens ?? [],
    camera,
    canGrab: (token) => Boolean(view?.ownTokensMovable) && controls(token) && !token.locked,
    onSelect: (tokenId) => openToken(tokenId),
    onDrag: (tokenId, at, final) => {
      if (!view || !scene) return;
      const clamped = {
        x: clamp(at.x, 0, WORLD_WIDTH),
        y: clamp(at.y, 0, WORLD_HEIGHT),
      };
      const current = heldRef.current;
      const fresh = !(current && current.tokenId === tokenId && !current.dropped);
      let dragId = current?.dragId ?? "";
      if (fresh) {
        if (blockedRef.current === tokenId) {
          if (final) blockedRef.current = null;
          return;
        }
        const holder = holds.get(tokenId);
        if (holder && holder !== name) {
          toast(`${holder} está movendo este token`);
          blockedRef.current = final ? null : tokenId;
          return;
        }
        dragId = createId("drag");
        drag("grab", scene.id, tokenId, dragId, clamped);
      }
      hold({
        tokenId,
        at: clamped,
        dragId,
        dropped: final,
      });
      setDragCamera(final ? null : (shown) => shown ?? camera);
      if (!fresh || final) {
        drag(final ? "drop" : "move", scene.id, tokenId, dragId, clamped);
      }
    },
    onCamera: setOwnCamera,
    onPoint: point,
    pen: drawing
      ? {
          onPreview: setPenPoints,
          onStroke: (points) => scene && draw(scene.id, points, PLAYER_PEN_COLOR),
        }
      : undefined,
  });
  const selected = scene?.tokens.find((token) => token.id === selectedId) ?? null;
  function openToken(tokenId: string | null) {
    setSelectedId(tokenId);
    const token = scene?.tokens.find((entry) => entry.id === tokenId);
    if (!token || aspect <= 0 || aspect >= 1) return;
    const hidden =
      token.y > camera.y + camera.height * 0.35 ||
      token.x < camera.x + camera.width * 0.15 ||
      token.x > camera.x + camera.width * 0.85;
    if (hidden) {
      setOwnCamera(
        keepOnMap({
          ...camera,
          x: token.x - camera.width / 2,
          y: token.y - camera.height * 0.22,
        }),
      );
    }
  }
  const mine = ownTokens(scene, userId);
  const [firstToken] = mine;
  const linkedId = mine.find((token) => token.characterId)?.characterId;
  const characterId =
    [chosenId, linkedId].find((id) => characters.some((character) => character.id === id)) ??
    characters[0]?.id;
  const closeSheet = useCallback(() => setExpanded(false), []);
  const ownArea = userId !== null && target.tabletopId !== null && (
    <>
      <PlayerBar
        tabletopId={target.tabletopId}
        characterId={characterId}
        search={search}
        onSheet={() => setExpanded(true)}
        onCenterToken={
          firstToken && !view?.pause
            ? () => setOwnCamera(centerCamera(camera, firstToken))
            : undefined
        }
      />
      {expanded && (
        <HandDrawer onClose={closeSheet}>
          <HandCard
            view={view}
            userId={userId}
            status={status}
            sheets={{ search, characters, characterId, onChoose: setChosenId }}
            onOpenToken={(tokenId) => {
              setExpanded(false);
              openToken(tokenId);
            }}
          />
        </HandDrawer>
      )}
    </>
  );
  const soundControls = (
    <div className="pointer-events-auto flex flex-none">
      <ScreenTool
        type="button"
        className="rounded-r-none"
        title={soundOn ? "Desligar o som" : "Ligar o som"}
        aria-label={soundOn ? "Desligar o som" : "Ligar o som"}
        aria-pressed={soundOn}
        onClick={sound.toggle}
      >
        {soundOn ? <IconVolume aria-hidden="true" /> : <IconVolumeOff aria-hidden="true" />}
      </ScreenTool>
      <Popover.Root>
        <ScreenTool
          as={Popover.Trigger}
          className="justify-center rounded-l-none border-l-0 hover:bg-hover data-popup-open:bg-brand-soft"
          title="Ajustar volumes"
          aria-label="Ajustar volumes"
        >
          <IconAdjustmentsHorizontal aria-hidden="true" />
          <span>Volumes</span>
        </ScreenTool>
        <Popover.Portal>
          <Popover.Positioner className="z-30" sideOffset={8} align="end">
            <Popover.Popup
              className="grid w-[min(288px,calc(100vw-20px))] max-h-(--available-height) gap-2 overflow-y-auto rounded-lg border border-line bg-surface p-4 text-text shadow-lg"
              aria-label="Meu volume"
            >
              {sound.musicName && (
                <div className="flex items-center gap-2.5 min-w-0 pb-2 border-b border-line [font:600_var(--text-md)/1.35_var(--font-sans)]">
                  <Equalizer />
                  <span className="sr-only">Tocando agora:</span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">{sound.musicName}</span>
                </div>
              )}
              {sound.failed && (
                <Button onClick={sound.retry}>Um som não abriu. Tentar de novo</Button>
              )}
              {[musicVolume, ambientVolume, effectsVolume, voicesVolume].map((control) => (
                <div key={control.label} className="grid gap-1">
                  <div className="flex justify-between [font:600_var(--text-sm)/1.35_var(--font-sans)]">
                    {control.label}
                    <span className="tabular-nums">{control.value}%</span>
                  </div>
                  <Range {...control} min={0} max={100} step={1} />
                </div>
              ))}
              <span className="text-[length:var(--text-xs)] text-muted">
                Só você ouve esses ajustes.
              </span>
              {userId !== null && (
                <SwitchRow
                  label="Avisar quando for a minha vez"
                  checked={turnCall.enabled}
                  onChange={turnCall.setEnabled}
                />
              )}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
  if (!view || !scene) {
    const alone = target.tabletopId === null && masterWaits === null;
    const waitingText = masterWaits?.pause ?? (alone ? LOCAL_WAITING : SESSION_WAITING);
    return (
      <ScreenBox>
        <PageTitle title="Tela dos jogadores" />
        <WaitingRoom
          title={campaign?.name ?? "Aguardando a mesa"}
          message={(outdated ? OUTDATED : STATUS_TEXT[status]) ?? waitingText}
          coverUrl={campaign?.coverUrl}
        >
          <RetryConnection connection={connection} onRetry={retry} />
          {campaign && roster && <WaitingPeople campaignId={campaign.id} present={roster} />}
          {alone && (
            <Link to="/guest" className={buttonClass("secondary")}>
              Ir para a mesa rápida
            </Link>
          )}
          {status === "unauthorized" && (
            <Link
              to="/"
              state={{
                from: location.pathname,
              }}
              className={buttonClass("secondary")}
            >
              Entrar de novo
            </Link>
          )}
        </WaitingRoom>
        <div className="absolute z-3 top-2.5 right-[60px] flex items-center gap-1.5">{exit}</div>
        <FullscreenButton />
        {ownArea}
      </ScreenBox>
    );
  }
  return (
    <>
      <ScreenBox>
        <PageTitle title={pageTitle} />
        <h1 className="sr-only">Tela dos jogadores</h1>
        <div
          className="[--under-turns:62px] max-xl:data-turns:[--under-turns:134px] xl:data-turns:[--under-turns:88px] relative col-start-1 row-start-1 min-w-0 min-h-0"
          data-turns={Boolean(view.initiative && !view.pause) || undefined}
        >
          <div ref={stageRef} className="absolute inset-x-0 top-0 h-dvh">
            <SceneCanvas
              ref={svgRef}
              className="block size-full touch-none cursor-crosshair"
              scene={scene}
              audience="players"
              label={`Cena ${view.sceneNumber}, ${scene.name}`}
              objectImages={view.objectImages}
              tokenImages={view.tokenImages}
              glidingTokens={gliding}
              tokenImageStatus={tokenImageStatus}
              objectImageStatus={objectImageStatus}
              display={view.display}
              framing={framing(camera)}
              selection={selected ? new Set([selected.id]) : undefined}
              overlay={
                <>
                  {view.ruler && (
                    <Measure
                      from={view.ruler.from}
                      to={view.ruler.to}
                      grid={scene.grid}
                      zoom={WORLD_WIDTH / camera.width}
                    />
                  )}
                  <SketchMarks sketches={sketches} />
                  <PingMarks pings={pings} />
                  {penPoints && (
                    <polyline
                      points={polylinePoints(penPoints)}
                      fill="none"
                      stroke={PLAYER_PEN_COLOR}
                      strokeWidth={PLAYER_STROKE_SIZE}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </>
              }
              {...gestures}
            />
          </div>
          {!view.pause && (view.clocks.length > 0 || view.resources.length > 0) && (
            <div className="absolute z-1 top-(--under-turns) left-2.5 max-w-[min(320px,calc(100%-20px))] max-h-[calc(100%-var(--under-turns)-16px)] overflow-auto overscroll-contain wrap-anywhere rounded-md grid justify-items-start gap-2 [scrollbar-width:thin] in-[:has(>[data-offline])]:top-[calc(var(--under-turns)+50px)] in-[:has(>[data-offline])]:max-h-[calc(100%-var(--under-turns)-66px)]">
              {view.clocks.length > 0 && (
                <ul
                  className="grid gap-1.5 m-0 py-2 px-2.5 list-none text-text bg-surface shadow-md [&_svg]:flex-none [&_li]:flex [&_li]:items-center [&_li]:gap-2 [&_li]:[font:600_var(--text-xs)/1.2_var(--font-sans)]"
                  aria-label="Relógios"
                >
                  {view.clocks.map((clock) => (
                    <li key={clock.id}>
                      <ClockFace segments={clock.segments} filled={clock.filled} size={40} />
                      <span>{clock.name}</span>
                    </li>
                  ))}
                </ul>
              )}
              {view.resources.length > 0 && (
                <dl
                  className="grid gap-1 min-w-40 m-0 py-2 px-3 text-text bg-surface shadow-md [&_div]:flex [&_div]:items-baseline [&_div]:justify-between [&_div]:gap-4 [&_dt]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_dd]:m-0 [&_dd]:[font-family:var(--font-stencil)] [&_dd]:text-[length:var(--text-xl)] [&_dd]:font-normal [&_dd]:leading-none [&_dd]:tabular-nums"
                  aria-label="Recursos do grupo"
                >
                  {view.resources.map((resource) => (
                    <div key={resource.id}>
                      <dt>{resource.name}</dt>
                      <dd>{resource.value.toLocaleString("pt-BR")}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          )}
          {view.poll && (
            <div hidden={Boolean(view.pause || selected)}>
              <PollCard key={view.poll.id} poll={view.poll} onVote={vote} />
            </div>
          )}
          <div className="absolute z-3 top-2.5 right-[60px] left-2.5 flex items-center justify-end gap-1.5 pointer-events-none max-[480px]:has-[>[data-follow]]:[&>[data-scene-tag]]:hidden">
            {!view.pause && (
              <p
                data-scene-tag
                className="flex items-baseline min-w-0 gap-1.5 my-0 mr-auto ml-0 py-[9px] px-2.5 [font:600_var(--text-sm)/1.2_var(--font-sans)] [&_span:last-child]:truncate text-text bg-raised rounded-md shadow-md pointer-events-none"
                title={scene.name}
              >
                <span className="[font:400_var(--text-display-sm)/1_var(--font-stencil)] tracking-normal">
                  {view.sceneNumber}
                </span>
                {ownCamera ? (
                  <span className="camera-label">Câmera livre</span>
                ) : (
                  <span className="camera-label">Visão do mestre</span>
                )}
                <span>{scene.name}</span>
              </p>
            )}
            {!view.pause && ownCamera && (
              <ScreenTool
                type="button"
                data-follow
                title="Ver a mesma parte do mapa que o mestre"
                onClick={() => setOwnCamera(null)}
              >
                <IconFocusCentered aria-hidden="true" />
                <span>Voltar ao mestre</span>
              </ScreenTool>
            )}
            {exit}
            {soundControls}
            {!view.pause && canDraw && (
              <ScreenTool
                type="button"
                title={penOn ? "Parar de desenhar" : "Desenhar no mapa"}
                aria-pressed={penOn}
                onClick={() => setPenOn((current) => !current)}
              >
                <IconPencil aria-hidden="true" />
                <span>{penOn ? "Parar de desenhar" : "Desenhar no mapa"}</span>
              </ScreenTool>
            )}
          </div>
          {view.pause && (
            <div
              className="absolute inset-x-0 top-0 h-dvh z-2 grid place-items-center overflow-y-auto wrap-anywhere pt-[54px] pb-2.5 bg-bg/92 [&_h2]:m-0 [&_h2]:[font:800_clamp(var(--text-2xl),3.4vw,var(--text-pause))/1.15_var(--font-sans)] [&_h2]:tracking-[-0.015em] [&_h2]:text-balance"
              role="status"
            >
              <WaitingText>
                <p>Pausa</p>
                <h2>{view.pause}</h2>
              </WaitingText>
            </div>
          )}
          <YoutubeScreens className="absolute z-2 top-(--under-turns) right-2.5 grid gap-2" />
          <FullscreenButton />
          {view.initiative && !view.pause && (
            <PlayerTurns initiative={view.initiative} mine={myTurn !== null} />
          )}
          {!view.pause && selected && (
            <TokenCard
              key={selected.id}
              token={selected}
              cellSize={scene.grid.size}
              controlled={controls(selected)}
              allowed={view.ownTokensMovable}
              characters={characters}
              onChange={(change) => patchToken(scene.id, selected.id, change)}
              onClose={() => setSelectedId(null)}
            />
          )}
          {!view.pause && !view.poll && !selected && missingImage && (
            <div
              className="absolute z-2 top-1/2 left-1/2 inline-flex items-center gap-2.5 py-2.5 px-4 -translate-x-1/2 -translate-y-1/2 [font:600_var(--text-sm)/1.3_var(--font-sans)] text-text bg-surface/92 border border-line-strong rounded-md shadow-md pointer-events-none data-floating:top-auto data-floating:bottom-[18px] data-floating:translate-y-0 [&_svg]:flex-none [&_svg]:size-[18px] [&_svg]:text-muted"
              data-floating={scene.background.imageDataUrl ? true : undefined}
              role="status"
            >
              {mapImageStatus === "loading" ? (
                <>
                  <IconLoader2
                    className="motion-safe:not-in-data-reduce-motion:animate-spin"
                    aria-hidden="true"
                  />
                  <span>Carregando o mapa…</span>
                </>
              ) : (
                <>
                  <IconPhotoOff aria-hidden="true" />
                  <span>
                    {mapImageStatus ? "O mapa não chegou." : "Uma imagem da cena não chegou."}
                  </span>
                  <TextButton className="pointer-events-auto" onClick={retryImages}>
                    Tentar de novo
                  </TextButton>
                </>
              )}
            </div>
          )}
          {!view.pause && (
            <div
              className="data-covered:max-md:hidden"
              data-covered={Boolean(view.poll || selected || missingImage) || undefined}
            >
              <ZoomControls
                named
                zoom={WORLD_WIDTH / camera.width}
                onZoom={(factor) => setOwnCamera(zoomCamera(camera, cameraCenter(camera), factor))}
                onReset={() => setOwnCamera(WHOLE_MAP)}
              />
            </div>
          )}
          {(status === "offline" || status === "denied") && (
            <ConnectionNote data-offline role={status === "denied" ? "alert" : "status"}>
              {STATUS_TEXT[status]} <RetryConnection connection={connection} onRetry={retry} />
            </ConnectionNote>
          )}
          {status === "unauthorized" && (
            <ConnectionNote data-offline role="alert">
              {STATUS_TEXT.unauthorized}{" "}
              <Link
                to="/"
                state={{
                  from: location.pathname,
                }}
                className={textButtonClass()}
              >
                Entrar de novo
              </Link>
            </ConnectionNote>
          )}
        </div>
        {ownArea}
      </ScreenBox>
      {target.tabletopId !== null && view.highlight && (
        <ForgeHighlight
          key={view.highlight}
          tabletopId={target.tabletopId}
          documentId={view.highlight}
        />
      )}
    </>
  );
}

function ScreenBox({ children, ...props }: ComponentProps<"main">) {
  return (
    <main
      className="fixed inset-0 grid grid-cols-1 grid-rows-[minmax(0,1fr)_auto] overflow-hidden text-text bg-bg"
      {...props}
    >
      {children}
    </main>
  );
}

function ConnectionNote({ children, ...props }: ComponentProps<"p">) {
  return (
    <p
      className="absolute z-4 top-(--under-turns) w-max max-w-[calc(100%-24px)] rounded-md left-1/2 m-0 py-1.5 px-3 -translate-x-1/2 [font:700_var(--text-xs)/1.4_var(--font-sans)] text-text bg-surface shadow-md"
      {...props}
    >
      {children}
    </p>
  );
}
