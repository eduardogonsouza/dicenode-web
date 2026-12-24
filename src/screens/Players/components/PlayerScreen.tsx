import { PlayerTurns } from "@/screens/Players/components/PlayerTurns";
import { Popover } from "@base-ui/react/popover";
import { Range } from "@/components/PaperControls";
import { readStored, writeStored } from "@/utils/storage";
import { z } from "zod";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { createId } from "@/utils/id";
import { HOLD_TIMEOUT_MS, isOwnEcho } from "@/hooks/live/usePlayerMovePreviews";
import { Card } from "@/components/Card";
import { parseScene } from "@/utils/tabletop/model/schema";
import { SceneCanvas } from "@/components/SceneCanvas";
import { PingMarks } from "@/components/PingMarks";
import { SketchMarks } from "@/components/SketchMarks";
import { Measure } from "@/components/DraftLayer";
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
import { buttonClass } from "@/components/Button";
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
import { usePlayerAudio } from "@/hooks/live/usePlayerAudio";
import { useAudioBlockedNotice } from "@/hooks/tabletop/useAudioNotices";
import { TokenCard } from "@/screens/Players/components/TokenCard";
import { HandDrawer } from "@/screens/Players/components/HandDrawer";
import { keepOnMap, usePlayerGestures } from "@/screens/Players/components/usePlayerGestures";
import { PANEL_MUTED } from "@/components/panelClasses";
import { ForgeCube } from "@/screens/Players/components/ForgeCube";
import { ForgeHighlight } from "@/screens/Players/components/ForgeHighlight";
import { useRefreshForge } from "@/hooks/forge/queries";
const PLAYER_SCREEN_HAND = "grid";
const PLAYER_SCREEN_ORDER =
  "grid max-h-[min(30dvh,210px)] overflow-y-auto wrap-anywhere [scrollbar-width:thin] m-0 py-0 pr-0 pl-[22px] [font:400_var(--text-md)/26px_var(--font-sans)] [&_li[aria-current]]:font-bold [&_li[aria-current]]:underline [&_li[aria-current]]:decoration-2 [&_li[aria-current]]:underline-offset-4";
const PLAYER_SCREEN_SECTION = "grid gap-1 mt-1.5";
const PLAYER_SCREEN_SECTION_TITLE =
  "m-0 [font:600_var(--text-xs)/24px_var(--font-sans)] border-b border-line";
const PLAYER_SCREEN_MINE =
  "grid m-0 p-0 list-none [&_li]:grid [&_li]:py-1 [&_li]:border-b [&_li]:border-line [&_b]:[font:800_var(--text-md)/1.4_var(--font-sans)] [&_span]:m-0 [&_span]:[font:400_var(--text-sm)/1.5_var(--font-sans)] [&_span]:text-muted";
const PLAYER_SCREEN_MINE_OPEN =
  "justify-self-start min-h-11 wrap-anywhere p-0 [font:800_var(--text-lg)/1.4_var(--font-sans)] text-text text-left underline decoration-1 underline-offset-[3px] bg-transparent border-none cursor-pointer focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2";
const PLAYER_SCREEN_WHERE =
  "mt-3.5 mx-0 mb-0 [font:400_var(--text-sm)/1.5_var(--font-sans)] text-muted";
const PLAYER_SCREEN_POLL =
  "absolute z-2 bottom-[18px] left-1/2 grid gap-2.5 w-[min(420px,calc(100%-36px))] max-h-[calc(100%-84px)] overflow-y-auto overscroll-contain wrap-anywhere border border-line-strong rounded-lg py-3.5 px-4 text-text bg-surface shadow-md -translate-x-1/2 [&_h2]:m-0 [&_h2]:[font:800_var(--text-touch)/1.25_var(--font-sans)] [&_h2]:text-balance [&_p]:m-0 [&_p]:[font:400_var(--text-sm)/1.4_var(--font-sans)]";
const PLAYER_SCREEN_POLL_OPTIONS = "flex flex-wrap gap-2";
const POLL_OPTION =
  "max-w-full min-h-11 py-2 px-3.5 wrap-anywhere [font:600_var(--text-xs)/1.3_var(--font-sans)] text-text bg-transparent border border-line-strong rounded-md cursor-pointer aria-pressed:bg-brand-soft aria-pressed:border-brand";
const PLAYER_SCREEN_FULLSCREEN =
  "absolute z-3 top-2.5 right-2.5 grid place-items-center w-[38px] h-[42px] p-0 text-muted bg-bg/88 border border-line rounded-md opacity-70 [transition:opacity_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] focus-visible:text-text focus-visible:opacity-100 hover:not-focus-visible:text-text hover:not-focus-visible:opacity-100 hover:bg-bg hover:border-muted [&_svg]:size-[18px]";
const PLAYER_SCREEN_TOOL =
  "flex-none pointer-events-auto inline-flex items-center gap-2 max-[900px]:justify-center max-[900px]:min-w-[42px] max-[900px]:min-h-[42px] max-[900px]:p-0 max-[900px]:not-data-follow:[&_span]:sr-only data-follow:px-3 min-[900px]:min-h-9 min-[900px]:py-0 min-[900px]:px-3 [font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-bg/88 border border-line rounded-md cursor-pointer justify-self-center no-underline not-data-follow:aria-pressed:bg-brand-soft not-data-follow:aria-pressed:border-brand [&_svg]:size-[18px] [&_svg]:text-brand-ink data-follow:bg-brand data-follow:text-on-brand data-follow:border-transparent data-follow:[&_svg]:text-current";
const PLAYER_SCREEN_SCREEN =
  "fixed inset-0 grid grid-cols-1 grid-rows-[minmax(0,1fr)_auto_auto] overflow-hidden text-text bg-bg data-waiting:place-items-center data-waiting:grid-cols-[1fr] data-waiting:grid-rows-[1fr]";
const PLAYER_SCREEN_WAITING_BOARD = "absolute inset-0 size-full";
const PLAYER_SCREEN_WAITING =
  "relative grid justify-items-center gap-2.5 max-w-[44ch] p-6 text-center [&_h1]:m-0 [&_h1]:[font:800_clamp(var(--text-2xl),3vw,var(--text-roll))/1.1_var(--font-sans)] [&_h1]:tracking-[-0.015em] [&_h1]:text-balance [&_p]:m-0 [&_p:not(.text-balance)]:text-pretty [&_p]:[font:400_var(--text-md)/1.6_var(--font-sans)] [&_p]:text-muted";
const PLAYER_SCREEN_STAGE = "relative col-start-1 row-start-1 min-w-0 min-h-0 bg-bg";
const PLAYER_SCREEN_BOARD = "block size-full touch-none cursor-crosshair";
const PLAYER_SCREEN_CORNER =
  "absolute z-1 top-[62px] left-2.5 max-w-[min(320px,calc(100%-20px))] max-h-[calc(100%-78px)] overflow-auto overscroll-contain wrap-anywhere rounded-md grid justify-items-start gap-2 [scrollbar-width:thin] in-[:has(>[data-offline])]:top-28 in-[:has(>[data-offline])]:max-h-[calc(100%-128px)]";
const PLAYER_SCREEN_CLOCKS =
  "grid gap-1.5 m-0 py-2 px-2.5 list-none text-text bg-surface shadow-md [&_svg]:flex-none [&_li]:flex [&_li]:items-center [&_li]:gap-2 [&_li]:[font:600_var(--text-xs)/1.2_var(--font-sans)]";
const PLAYER_SCREEN_RESOURCES =
  "grid gap-1 min-w-40 m-0 py-2 px-3 text-text bg-surface shadow-md [&_div]:flex [&_div]:items-baseline [&_div]:justify-between [&_div]:gap-4 [&_dt]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_dd]:m-0 [&_dd]:[font-family:var(--font-stencil)] [&_dd]:text-[length:var(--text-xl)] [&_dd]:font-normal [&_dd]:leading-none [&_dd]:tabular-nums";
const PLAYER_SCREEN_TOOLS =
  "absolute z-3 top-2.5 right-[60px] left-2.5 flex items-center justify-end gap-1.5 pointer-events-none data-forge:right-[106px] max-[400px]:data-forge:has-[>:nth-child(5)]:[&>[data-scene-tag]]:hidden";
const PLAYER_SCREEN_SCENE_TAG =
  "flex items-baseline min-w-0 gap-1.5 my-0 mr-auto ml-0 py-[9px] px-2.5 [font:600_var(--text-sm)/1.2_var(--font-sans)] [&_span:last-child]:truncate text-text bg-raised rounded-md shadow-md pointer-events-none";
const PLAYER_SCREEN_NUMBER =
  "[font:400_var(--text-display-sm)/1_var(--font-stencil)] tracking-normal";
const PLAYER_SCREEN_PAUSE =
  "absolute inset-0 z-2 grid place-items-center overflow-y-auto wrap-anywhere pt-[54px] pb-2.5 bg-bg/92 [&_h2]:m-0 [&_h2]:[font:800_clamp(var(--text-2xl),3.4vw,var(--text-pause))/1.15_var(--font-sans)] [&_h2]:tracking-[-0.015em] [&_h2]:text-balance";
const PLAYER_SCREEN_MAP_STATUS =
  "absolute z-2 top-1/2 left-1/2 inline-flex items-center gap-2.5 py-2.5 px-4 -translate-x-1/2 -translate-y-1/2 [font:600_var(--text-sm)/1.3_var(--font-sans)] text-text bg-surface/92 border border-line-strong rounded-md shadow-md pointer-events-none data-floating:top-auto data-floating:bottom-[18px] data-floating:translate-y-0 [&_svg]:flex-none [&_svg]:size-[18px] [&_svg]:text-muted";
const PLAYER_SCREEN_SPINNER = "motion-safe:not-in-data-reduce-motion:animate-spin";
const PLAYER_SCREEN_OFFLINE =
  "absolute z-4 top-[62px] w-max max-w-[calc(100%-24px)] rounded-md left-1/2 m-0 py-1.5 px-3 -translate-x-1/2 [font:700_var(--text-xs)/1.4_var(--font-sans)] text-text bg-surface shadow-md";
const PLAYER_SCREEN_ROUND = "[font:400_var(--text-lg)/1_var(--font-stencil)] tracking-normal";
interface PlayerScreenProps {
  target: LiveTarget;
  userId: string | null;
  name: string;
  characters?: CharacterRecord[];
  exitTo?: string;
}
const LOCAL_WAITING =
  "Esta tela só recebe a mesa rápida aberta neste mesmo navegador. Na mesa, abra o painel Jogadores veem e clique em Abrir a tela dos jogadores.";
interface SheetChoice {
  characters: CharacterRecord[] | undefined;
  chosenId: string | null;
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
const EMPTY_SCENE = parseScene({
  id: "aguardando",
  name: "",
});
const PLAYER_PEN_COLOR = waxColors[4].value;
const STATUS_TEXT: Partial<Record<LiveStatus, string>> = {
  connecting: "Conectando à mesa…",
  offline: "Sem conexão com a mesa. Tentando de novo.",
  unauthorized: "Sua sessão expirou. Entre de novo para ver a mesa.",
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
function useCurrentTurn(initiative: LiveView["initiative"]) {
  const index = initiative?.combatants.findIndex((entry) => entry.id === initiative.currentId);
  const current = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const row = current.current;
    if (!row) return;
    const reveal = () =>
      row.scrollIntoView({
        block: "nearest",
        inline: "nearest",
      });
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(row.parentElement ?? row);
    return () => observer.disconnect();
  }, [index, initiative?.currentId, initiative?.combatants.length]);
  return current;
}
function situationOf(view: LiveView, userId: string | null) {
  const { initiative, scene } = view;
  const current = initiative?.combatants.find((entry) => entry.id === initiative.currentId);
  const currentOwner = scene.tokens.find((token) => token.id === current?.tokenId)?.ownerId;
  return !initiative
    ? "Fora de combate"
    : current && userId !== null && currentOwner === userId
      ? "Sua vez"
      : current
        ? `Vez de ${current.name}`
        : initiative.announceHiddenTurn
          ? "Turno oculto"
          : "Ordem de ação";
}
function HandCard({
  view,
  userId,
  status,
  sheets,
  onOpenToken,
}: {
  view: LiveView;
  userId: string | null;
  status: LiveStatus;
  sheets: SheetChoice;
  onOpenToken: (tokenId: string) => void;
}) {
  const { initiative, scene } = view;
  const current = useCurrentTurn(initiative);
  const mine = scene.tokens.filter((token) => userId !== null && token.ownerId === userId);
  return (
    <aside className={PLAYER_SCREEN_HAND} aria-label="Minha ficha">
      <Card label="Minha ficha" title={initiative ? "Ordem de ação" : "Minha ficha"}>
        {initiative ? (
          <ol className={PLAYER_SCREEN_ORDER}>
            {initiative.combatants.map((entry) => (
              <li
                key={entry.id}
                ref={entry.id === initiative.currentId ? current : undefined}
                aria-current={entry.id === initiative.currentId ? "step" : undefined}
              >
                {entry.name}
              </li>
            ))}
          </ol>
        ) : (
          <p className={PANEL_MUTED}>A ordem de ação aparece aqui quando o combate começar.</p>
        )}
        {userId !== null && (
          <section className={PLAYER_SCREEN_SECTION} aria-label="Seu token">
            <h3 className={PLAYER_SCREEN_SECTION_TITLE}>Seu token</h3>
            {mine.length === 0 ? (
              <p className={PANEL_MUTED}>O mestre ainda não te deu um token nesta cena.</p>
            ) : (
              <ul className={PLAYER_SCREEN_MINE}>
                {mine.map((token) => (
                  <li key={token.id}>
                    <button
                      type="button"
                      className={PLAYER_SCREEN_MINE_OPEN}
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
        {userId !== null && (
          <HandSheet
            {...sheets}
            linkedId={mine.find((token) => token.characterId)?.characterId ?? null}
          />
        )}
        <p className={PLAYER_SCREEN_WHERE}>
          {view.title} · {view.sceneNumber} {scene.name}
        </p>
        {STATUS_TEXT[status] && <p className={PANEL_MUTED}>{STATUS_TEXT[status]}</p>}
      </Card>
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
    <section className={PLAYER_SCREEN_POLL} aria-label="Votação">
      <h2>{poll.question || "Votação"}</h2>
      <div className={PLAYER_SCREEN_POLL_OPTIONS}>
        {poll.options.map((option, index) => (
          <button
            key={option}
            type="button"
            className={POLL_OPTION}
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
      className={PLAYER_SCREEN_FULLSCREEN}
      aria-label={full ? "Sair da tela cheia" : "Tela cheia"}
      onClick={toggle}
    >
      {full ? <IconMinimize aria-hidden="true" /> : <IconMaximize aria-hidden="true" />}
    </button>
  );
}
function usePlayerVolume(userId: string | null, channel: "music" | "effects") {
  const key = `dicenode-player-${channel}:${userId ?? "guest"}`;
  const [value, onChange] = useState(() => readStored(key, z.int().min(0).max(100)) ?? 100);
  return {
    label: channel === "music" ? "Música" : "Efeitos sonoros",
    value,
    onChange,
    onCommit: (next: number) => writeStored(key, next),
  };
}

export function PlayerScreen({ target, userId, name, characters, exitTo }: PlayerScreenProps) {
  const exit = exitTo && (
    <Link to={exitTo} className={PLAYER_SCREEN_TOOL} title="Sair da mesa">
      <IconArrowLeft aria-hidden="true" />
      <span>Sair da mesa</span>
    </Link>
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
  const [held, setHeld] = useState<Held | null>(null);
  const dragRef = useRef<string | null>(null);
  const blockedRef = useRef<string | null>(null);
  const {
    view,
    musicFile,
    musicStart,
    status,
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
  } = useLiveReceiver(target, identity, {
    onForge: () => void refreshForge(),
    onEffect: (url, volume) => audio.playEffect(url, volume),
    onDragDenied: (message) => {
      if (message.dragId !== dragRef.current) return;
      dragRef.current = null;
      blockedRef.current = message.tokenId;
      setHeld(null);
      toast(deniedText(message));
    },
    onDragMove: (dragId) =>
      setHeld((current) =>
        current?.dropped && isOwnEcho(dragId, current.dragId) ? null : current,
      ),
  });
  const [penOn, setPenOn] = useState(false);
  const [penPoints, setPenPoints] = useState<Point[] | null>(null);
  const canDraw = Boolean(view?.playersDraw) && userId !== null;
  const drawing = penOn && canDraw && !view?.pause;
  const soundtrack = view?.soundtrack;
  const url =
    soundtrack?.url ?? (musicFile && musicFile.id === soundtrack?.id ? musicFile.url : null);
  const musicVolume = usePlayerVolume(userId, "music");
  const effectsVolume = usePlayerVolume(userId, "effects");
  const audio = usePlayerAudio(
    url,
    ((soundtrack?.volume ?? 0) * musicVolume.value) / 100,
    soundtrack?.loop ?? false,
    musicStart,
    effectsVolume.value / 100,
  );
  const { soundOn } = audio;
  useAudioBlockedNotice(audio.blocked);
  const cube = target.tabletopId !== null && <ForgeCube tabletopId={target.tabletopId} />;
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
    const timer = setTimeout(
      () => setHeld((current) => (current?.dragId === heldDropped ? null : current)),
      HOLD_TIMEOUT_MS,
    );
    return () => clearTimeout(timer);
  }, [heldDropped]);
  const heldLive = held && !held.dropped ? held : null;
  useEffect(() => {
    if (!heldLive || !scene) return;
    const timer = setInterval(
      () => drag("move", scene.id, heldLive.tokenId, heldLive.dragId, heldLive.at),
      HOLD_KEEPALIVE_MS,
    );
    return () => clearInterval(timer);
  }, [heldLive, scene, drag]);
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
      const fresh = !(held && held.tokenId === tokenId && !held.dropped);
      let dragId = held?.dragId ?? "";
      if (fresh) {
        if (blockedRef.current === tokenId) {
          if (final) blockedRef.current = null;
          return;
        }
        const holder = holds.get(tokenId);
        if (holder) {
          if (blockedRef.current !== tokenId) toast(`${holder} está movendo este token`);
          blockedRef.current = final ? null : tokenId;
          return;
        }
        dragId = createId("drag");
        drag("grab", scene.id, tokenId, dragId, clamped);
      }
      dragRef.current = dragId;
      setHeld({
        tokenId,
        at: clamped,
        dragId,
        dropped: final,
      });
      setDragCamera(final ? null : (current) => current ?? camera);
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
  if (!view || !scene) {
    return (
      <>
        <main className={PLAYER_SCREEN_SCREEN} data-waiting>
          <PageTitle title="Tela dos jogadores" />
          <SceneCanvas
            className={PLAYER_SCREEN_WAITING_BOARD}
            scene={EMPTY_SCENE}
            audience="players"
            label="Mesa vazia"
            cover
          />
          <div className={PLAYER_SCREEN_WAITING} role="status">
            <h1>Aguardando a mesa</h1>
            <p className="text-balance">
              {(outdated ? OUTDATED : STATUS_TEXT[status]) ??
                (target.tabletopId === null
                  ? LOCAL_WAITING
                  : "Quando o mestre abrir a mesa, a cena aparece aqui.")}
            </p>
            {target.tabletopId === null && (
              <Link to="/guest" className={buttonClass("secondary")}>
                Ir para a mesa rápida
              </Link>
            )}
            {exit}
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
          </div>
          <FullscreenButton />
        </main>
        {cube}
      </>
    );
  }
  return (
    <>
      <main className={PLAYER_SCREEN_SCREEN} data-expanded={expanded || undefined}>
        <PageTitle title="Tela dos jogadores" />
        <h1 className="sr-only">Tela dos jogadores</h1>
        <div ref={stageRef} className={PLAYER_SCREEN_STAGE}>
          <SceneCanvas
            ref={svgRef}
            className={PLAYER_SCREEN_BOARD}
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
          {!view.pause && (view.clocks.length > 0 || view.resources.length > 0) && (
            <div className={PLAYER_SCREEN_CORNER}>
              {view.clocks.length > 0 && (
                <ul className={PLAYER_SCREEN_CLOCKS} aria-label="Relógios">
                  {view.clocks.map((clock) => (
                    <li key={clock.id}>
                      <ClockFace segments={clock.segments} filled={clock.filled} size={40} />
                      <span>{clock.name}</span>
                    </li>
                  ))}
                </ul>
              )}
              {view.resources.length > 0 && (
                <dl className={PLAYER_SCREEN_RESOURCES} aria-label="Recursos do grupo">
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
          <div className={PLAYER_SCREEN_TOOLS} data-forge={target.tabletopId !== null || undefined}>
            {!view.pause && (
              <p data-scene-tag className={PLAYER_SCREEN_SCENE_TAG} title={scene.name}>
                <span className={PLAYER_SCREEN_NUMBER}>{view.sceneNumber}</span>
                {ownCamera ? (
                  <span className="camera-label">Câmera livre</span>
                ) : (
                  <span className="camera-label">Visão do mestre</span>
                )}
                <span>{scene.name}</span>
              </p>
            )}
            {!view.pause && ownCamera && (
              <button
                type="button"
                data-follow
                className={PLAYER_SCREEN_TOOL}
                title="Ver a mesma parte do mapa que o mestre"
                onClick={() => setOwnCamera(null)}
              >
                <IconFocusCentered aria-hidden="true" />
                <span>Voltar ao mestre</span>
              </button>
            )}
            {exit}
            <div className="pointer-events-auto flex flex-none">
              <button
                type="button"
                className={`${PLAYER_SCREEN_TOOL} rounded-r-none`}
                title={soundOn ? "Desligar o som" : "Ligar o som"}
                aria-label={soundOn ? "Desligar o som" : "Ligar o som"}
                aria-pressed={soundOn}
                onClick={audio.toggle}
              >
                {soundOn ? <IconVolume aria-hidden="true" /> : <IconVolumeOff aria-hidden="true" />}
              </button>
              <Popover.Root>
                <Popover.Trigger
                  className={`${PLAYER_SCREEN_TOOL} justify-center rounded-l-none border-l-0 hover:bg-hover data-popup-open:bg-brand-soft`}
                  title="Ajustar volumes"
                  aria-label="Ajustar volumes"
                >
                  <IconAdjustmentsHorizontal aria-hidden="true" />
                  <span>Volumes</span>
                </Popover.Trigger>
                <Popover.Portal>
                  <Popover.Positioner className="z-30" sideOffset={8} align="end">
                    <Popover.Popup
                      className="grid w-56 gap-2 rounded-lg border border-line bg-surface p-4 text-text shadow-lg"
                      aria-label="Meu volume"
                    >
                      {[musicVolume, effectsVolume].map((control) => (
                        <div key={control.label} className="grid gap-1">
                          <div className="flex justify-between text-sm font-semibold">
                            {control.label}
                            <span className="tabular-nums">{control.value}%</span>
                          </div>
                          <Range {...control} min={0} max={100} step={1} />
                        </div>
                      ))}
                      <span className="text-xs text-muted">Só você ouve esses ajustes.</span>
                    </Popover.Popup>
                  </Popover.Positioner>
                </Popover.Portal>
              </Popover.Root>
            </div>
            {!view.pause && canDraw && (
              <button
                type="button"
                className={PLAYER_SCREEN_TOOL}
                title={penOn ? "Parar de desenhar" : "Desenhar no mapa"}
                aria-pressed={penOn}
                onClick={() => setPenOn((current) => !current)}
              >
                <IconPencil aria-hidden="true" />
                <span>{penOn ? "Parar de desenhar" : "Desenhar no mapa"}</span>
              </button>
            )}
          </div>
          {view.pause && (
            <div className={PLAYER_SCREEN_PAUSE} role="status">
              <div className={PLAYER_SCREEN_WAITING}>
                <p>Pausa</p>
                <h2>{view.pause}</h2>
              </div>
            </div>
          )}
          <FullscreenButton />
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
              className={PLAYER_SCREEN_MAP_STATUS}
              data-floating={scene.background.imageDataUrl ? true : undefined}
              role="status"
            >
              {mapImageStatus === "loading" ? (
                <>
                  <IconLoader2 className={PLAYER_SCREEN_SPINNER} aria-hidden="true" />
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
          {status === "offline" && (
            <p data-offline className={PLAYER_SCREEN_OFFLINE} role="status">
              {STATUS_TEXT.offline}
            </p>
          )}
          {status === "unauthorized" && (
            <p data-offline className={PLAYER_SCREEN_OFFLINE} role="alert">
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
            </p>
          )}
        </div>
        {view.initiative && !expanded && <PlayerTurns initiative={view.initiative} />}
        {(userId !== null || (characters?.length ?? 0) > 0) && (
          <HandDrawer
            open={expanded}
            onOpenChange={setExpanded}
            situation={situationOf(view, userId)}
            detail={
              view.initiative && (
                <>
                  Rodada <span className={PLAYER_SCREEN_ROUND}>{view.initiative.round}</span>
                </>
              )
            }
          >
            <HandCard
              view={view}
              userId={userId}
              status={status}
              sheets={{
                characters,
                chosenId,
                onChoose: setChosenId,
              }}
              onOpenToken={(tokenId) => {
                setExpanded(false);
                openToken(tokenId);
              }}
            />
          </HandDrawer>
        )}
      </main>
      {cube}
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
