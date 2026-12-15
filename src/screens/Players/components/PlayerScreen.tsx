import { useCallback, useMemo, useRef, useState, type CSSProperties } from "react";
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
  LiveCamera,
  LiveImageStatus,
  LiveInitiative,
  LivePoll,
  LiveSoundtrack,
  LiveStatus,
  LiveTarget,
  LiveView,
} from "@/types/live";
import type { AudioLibraryItem, Point, TabletopScene, TokenEntity } from "@/types/tabletop";
import { HandSheet } from "./HandSheet";
import { useLiveReceiver } from "@/hooks/live/useLiveReceiver";
import styles from "@/styles/live.module.scss";
import { PageTitle } from "@/components/PageHeader";
import { Link, useLocation } from "react-router";
import { buttonClass } from "@/components/Button";
import { textButtonClass } from "@/components/TextButton";
import { useWakeLock } from "@/hooks/browser";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/utils/tabletop/model/limits";
import { clamp } from "@/utils/schema";
import {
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
import { usePlayback } from "@/utils/tabletop/editor/audio";
import { TokenCard } from "./TokenCard";
import { HandDrawer } from "./HandDrawer";
import { keepOnMap, usePlayerGestures } from "./usePlayerGestures";
import { useSyncExternalStore } from "react";
import sheet from "@/styles/components.module.scss";
import { ForgeCube } from "./ForgeCube";
import { useRefreshForge } from "@/hooks/forge/queries";

interface PlayerScreenProps {
  target: LiveTarget;
  userId: string | null;
  name: string;
  characters?: CharacterRecord[];
  exitTo?: string;
}

const LOCAL_WAITING =
  "Esta tela só recebe a mesa rápida aberta neste mesmo navegador. Na mesa, use o botão Tela dos jogadores, no alto.";

interface SheetChoice {
  characters: CharacterRecord[] | undefined;
  chosenId: string | null;
  onChoose: (id: string) => void;
}

interface Held {
  tokenId: string;
  at: Point;
  revision: number;
}

const EMPTY_SCENE = parseScene({ id: "aguardando", name: "" });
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
      token.id === held.tokenId ? { ...token, ...held.at } : token,
    ),
  };
}

function TurnRuler({ initiative, scene }: { initiative: LiveInitiative; scene: TabletopScene }) {
  const index = initiative.combatants.findIndex((entry) => entry.id === initiative.currentId);
  const numbers = new Map(scene.tokens.map((token, at) => [token.id, at + 1]));
  return (
    <div
      className={`${styles.playerScreenRuler} [@media(max-height:500px)]:h-10`}
      style={{ "--count": initiative.combatants.length, "--turn": index } as CSSProperties}
    >
      <ol
        className={styles.playerScreenMarks}
        aria-label={`Ordem de ação, rodada ${initiative.round}`}
      >
        {initiative.combatants.map((entry) => {
          const number = entry.tokenId ? numbers.get(entry.tokenId) : undefined;
          return (
            <li
              key={entry.id}
              className={`${styles.playerScreenMark} max-md:gap-[5px] max-md:px-2 [@media(max-height:500px)]:pt-3`}
              aria-current={entry.id === initiative.currentId ? "step" : undefined}
            >
              {number !== undefined && (
                <span
                  className={`${styles.playerScreenMarkNumber} [@media(max-height:500px)]:text-[14px]`}
                >
                  {number}
                </span>
              )}
              <span
                className={`${styles.playerScreenMarkName} [@media(max-height:500px)]:text-[12px]`}
              >
                {entry.name}
              </span>
            </li>
          );
        })}
      </ol>
      {index >= 0 && (
        <svg
          className={styles.playerScreenChalk}
          viewBox="0 0 100 10"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <filter id="regua-giz">
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale={2.5} />
            </filter>
          </defs>
          <path
            d="M3 6 C 30 4.5, 70 6.5, 97 5"
            fill="none"
            stroke="currentColor"
            strokeWidth={5}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            filter="url(#regua-giz)"
          />
        </svg>
      )}
    </div>
  );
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
  const mine = scene.tokens.filter((token) => userId !== null && token.ownerId === userId);

  return (
    <aside className={styles.playerScreenHand} aria-label="Minha ficha">
      <Card label="Minha ficha" title={initiative ? "Ordem de ação" : "Minha ficha"}>
        {initiative ? (
          <ol className={styles.playerScreenOrder}>
            {initiative.combatants.map((entry) => (
              <li
                key={entry.id}
                aria-current={entry.id === initiative.currentId ? "step" : undefined}
              >
                {entry.name}
              </li>
            ))}
          </ol>
        ) : (
          <p className={sheet.sheetMuted}>A ordem de ação aparece aqui quando o combate começar.</p>
        )}
        {userId !== null && (
          <section className={styles.playerScreenSection} aria-label="Seu token">
            <h3 className={styles.playerScreenSectionTitle}>Seu token</h3>
            {mine.length === 0 ? (
              <p className={sheet.sheetMuted}>O mestre ainda não te deu um token nesta cena.</p>
            ) : (
              <ul className={styles.playerScreenMine}>
                {mine.map((token) => (
                  <li key={token.id}>
                    <button
                      type="button"
                      className={styles.playerScreenMineOpen}
                      onClick={() => onOpenToken(token.id)}
                    >
                      {token.name}
                    </button>
                    <span>
                      {!view.ownTokensMovable
                        ? "O mestre travou os tokens dos jogadores agora."
                        : token.locked
                          ? "Travado pelo mestre: toque no nome para ver e mudar a vida."
                          : "Arraste no mapa para mover; toque para ver e mudar."}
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
        <p className={styles.playerScreenWhere}>
          {view.title} · {view.sceneNumber} {scene.name}
        </p>
        {STATUS_TEXT[status] && <p className={sheet.sheetMuted}>{STATUS_TEXT[status]}</p>}
      </Card>
    </aside>
  );
}

const WHOLE_MAP: LiveCamera = { x: 0, y: 0, width: WORLD_WIDTH, height: WORLD_HEIGHT };

function narrowFraming(camera: LiveCamera | null, aspect: number, focus: Point | null): LiveCamera {
  const base = camera ?? WHOLE_MAP;
  if (aspect <= 0 || base.width / base.height <= aspect) {
    return base;
  }
  const width = base.height * aspect;
  const center = focus
    ? clamp(focus.x, base.x + width / 2, base.x + base.width - width / 2)
    : base.x + base.width / 2;
  return { x: center - width / 2, y: base.y, width, height: base.height };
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
    <section className={styles.playerScreenPoll} aria-label="Votação">
      <h2>{poll.question || "Votação"}</h2>
      <div className={styles.playerScreenPollOptions}>
        {poll.options.map((option, index) => (
          <button
            key={option}
            type="button"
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
      {chosen !== null && <p role="status">Voto enviado. Dá para trocar até o mestre fechar.</p>}
    </section>
  );
}

function trackOf({ id, url, loop }: LiveSoundtrack): AudioLibraryItem {
  return { id, name: "", kind: "music", url, blobId: null, volume: 1, loop };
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
    void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen());
  return (
    <button
      type="button"
      className={styles.playerScreenFullscreen}
      aria-label={full ? "Sair da tela cheia" : "Tela cheia"}
      onClick={toggle}
    >
      {full ? <IconMinimize aria-hidden="true" /> : <IconMaximize aria-hidden="true" />}
    </button>
  );
}

export function PlayerScreen({ target, userId, name, characters, exitTo }: PlayerScreenProps) {
  const exit = exitTo && (
    <Link to={exitTo} className={styles.playerScreenTool}>
      <IconArrowLeft aria-hidden="true" />
      Sair da mesa
    </Link>
  );
  const [clientId] = useState(() => crypto.randomUUID());
  const identity = useMemo(() => ({ clientId, name }), [clientId, name]);
  const refreshForge = useRefreshForge();
  const { view, status, point, requestMove, patchToken, vote, draw, pings, sketches } =
    useLiveReceiver(target, identity, { onForge: () => void refreshForge() });
  const [penOn, setPenOn] = useState(false);
  const [penPoints, setPenPoints] = useState<Point[] | null>(null);
  const canDraw = Boolean(view?.playersDraw) && userId !== null;
  const drawing = penOn && canDraw;
  const [soundOn, setSoundOn] = useState(false);
  const soundtrack = view?.soundtrack ?? null;
  const track = useMemo(
    () => (soundOn && soundtrack ? trackOf(soundtrack) : null),
    [soundOn, soundtrack],
  );
  usePlayback(track, soundtrack?.volume ?? 0);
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
  const [held, setHeld] = useState<Held | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ownCamera, setOwnCamera] = useState<LiveCamera | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const activeHeld = held && view && held.revision === view.revision ? held : null;
  const scene = useMemo(
    () => (view ? moveToken(view.scene, activeHeld) : null),
    [view, activeHeld],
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
      const clamped = { x: clamp(at.x, 0, WORLD_WIDTH), y: clamp(at.y, 0, WORLD_HEIGHT) };
      setHeld({ tokenId, at: clamped, revision: view.revision });
      setDragCamera(final ? null : (current) => current ?? camera);
      requestMove(scene.id, tokenId, clamped, final);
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
        <main className={styles.playerScreenScreen} data-waiting>
          <PageTitle title="Tela dos jogadores" />
          <SceneCanvas
            className={styles.playerScreenWaitingBoard}
            scene={EMPTY_SCENE}
            audience="players"
            label="Mesa vazia"
            cover
          />
          <div className={styles.playerScreenWaiting} role="status">
            <h1>Aguardando a mesa</h1>
            <p className="text-balance">
              {STATUS_TEXT[status] ??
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
              <Link to="/" state={{ from: location.pathname }} className={buttonClass("secondary")}>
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
      <main className={styles.playerScreenScreen} data-expanded={expanded || undefined}>
        <PageTitle title="Tela dos jogadores" />
        <h1 className="sr-only">Tela dos jogadores</h1>
        <div ref={stageRef} className={styles.playerScreenStage}>
          <SceneCanvas
            ref={svgRef}
            className={styles.playerScreenBoard}
            scene={scene}
            audience="players"
            label={`Cena ${view.sceneNumber}, ${scene.name}`}
            objectImages={view.objectImages}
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
          {(view.clocks.length > 0 || view.resources.length > 0) && (
            <div className={styles.playerScreenCorner}>
              {view.clocks.length > 0 && (
                <ul className={styles.playerScreenClocks} aria-label="Relógios">
                  {view.clocks.map((clock) => (
                    <li key={clock.id}>
                      <ClockFace segments={clock.segments} filled={clock.filled} size={40} />
                      <span>{clock.name}</span>
                    </li>
                  ))}
                </ul>
              )}
              {view.resources.length > 0 && (
                <dl className={styles.playerScreenResources} aria-label="Recursos do grupo">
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
          {view.poll && <PollCard key={view.poll.id} poll={view.poll} onVote={vote} />}
          <div className={styles.playerScreenTools}>
            {exit}
            {view.soundtrack && (
              <button
                type="button"
                className={styles.playerScreenTool}
                aria-pressed={soundOn}
                onClick={() => setSoundOn((current) => !current)}
              >
                {soundOn ? <IconVolume aria-hidden="true" /> : <IconVolumeOff aria-hidden="true" />}
                {soundOn ? "Som ligado" : "Ligar o som"}
              </button>
            )}
            {canDraw && (
              <button
                type="button"
                className={styles.playerScreenTool}
                aria-pressed={penOn}
                onClick={() => setPenOn((current) => !current)}
              >
                <IconPencil aria-hidden="true" />
                {penOn ? "Parar de desenhar" : "Desenhar"}
              </button>
            )}
          </div>
          {view.pause && (
            <div className={styles.playerScreenPause} role="status">
              <div className={styles.playerScreenWaiting}>
                <p>Pausa</p>
                <h2>{view.pause}</h2>
              </div>
            </div>
          )}
          <FullscreenButton />
          {ownCamera && (
            <button
              type="button"
              className={styles.playerScreenFollow}
              onClick={() => setOwnCamera(null)}
            >
              <IconFocusCentered aria-hidden="true" />
              Voltar à vista do mestre
            </button>
          )}
          {selected && (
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
          {!view.pause && mapImageStatus && (
            <div
              className={styles.playerScreenMapStatus}
              data-floating={scene.background.imageDataUrl ? true : undefined}
              role="status"
            >
              {mapImageStatus === "loading" ? (
                <>
                  <IconLoader2 className={styles.playerScreenSpinner} aria-hidden="true" />
                  <span>Carregando o mapa…</span>
                </>
              ) : (
                <>
                  <IconPhotoOff aria-hidden="true" />
                  <span>Imagem indisponível</span>
                </>
              )}
            </div>
          )}
          {!view.pause && (
            <p className={`${styles.playerScreenSceneTag} max-md:left-2.5`}>
              <span className={styles.playerScreenNumber}>{view.sceneNumber}</span>
              {scene.name}
            </p>
          )}
          {status === "offline" && (
            <p className={styles.playerScreenOffline} role="status">
              {STATUS_TEXT.offline}
            </p>
          )}
          {status === "unauthorized" && (
            <p className={styles.playerScreenOffline} role="alert">
              {STATUS_TEXT.unauthorized}{" "}
              <Link to="/" state={{ from: location.pathname }} className={textButtonClass()}>
                Entrar de novo
              </Link>
            </p>
          )}
        </div>
        {view.initiative && <TurnRuler initiative={view.initiative} scene={scene} />}
        {(userId !== null || (characters?.length ?? 0) > 0) && (
          <HandDrawer
            open={expanded}
            onOpenChange={setExpanded}
            situation={situationOf(view, userId)}
            detail={
              view.initiative && (
                <>
                  Rodada <span className={styles.playerScreenRound}>{view.initiative.round}</span>
                </>
              )
            }
          >
            <HandCard
              view={view}
              userId={userId}
              status={status}
              sheets={{ characters, chosenId, onChoose: setChosenId }}
              onOpenToken={(tokenId) => {
                setExpanded(false);
                openToken(tokenId);
              }}
            />
          </HandDrawer>
        )}
      </main>
      {cube}
    </>
  );
}
