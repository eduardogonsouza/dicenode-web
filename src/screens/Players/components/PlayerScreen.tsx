import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { PaperCard } from "@/components/PaperCard";
import { parseScene } from "@/utils/tabletop/model/schema";
import { SceneCanvas } from "@/components/tabletop/stage/SceneCanvas";
import type { CharacterRecord } from "@/types/character";
import type { LiveCamera, LiveInitiative, LiveStatus, LiveTarget, LiveView } from "@/types/live";
import type { Point, TabletopScene, TokenEntity } from "@/types/tabletop";
import { HandSheet } from "./HandSheet";
import { useLiveReceiver } from "@/hooks/live/useLiveReceiver";
import styles from "@/styles/live.module.scss";
import { PageTitle } from "@/components/PageHeader";
import { Link, useLocation } from "react-router";
import { textButtonClass } from "@/components/TextButton";
import { useWakeLock } from "@/hooks/browser";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/utils/tabletop/model/limits";
import { clamp } from "@/utils/schema";
import { IconMaximize, IconMinimize } from "@tabler/icons-react";
import { useSyncExternalStore } from "react";
import sheet from "@/styles/components.module.scss";
import { ForgeCube } from "@/components/forge/ForgeCube";
import { useRefreshForge } from "@/hooks/forge/queries";

interface PlayerScreenProps {
  target: LiveTarget;
  userId: string | null;
  name: string;
  characters?: CharacterRecord[];
}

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

const STATUS_TEXT: Partial<Record<LiveStatus, string>> = {
  connecting: "Conectando à mesa…",
  offline: "Sem conexão com a mesa. Tentando de novo.",
  unauthorized: "Sua sessão expirou. Entre de novo para ver a mesa.",
};

function framingOf(view: LiveView, scene: TabletopScene, userId: string | null, aspect: number) {
  const current = view.initiative?.combatants.find(
    (entry) => entry.id === view.initiative?.currentId,
  );
  const focus =
    scene.tokens.find((token) => token.id === current?.tokenId) ??
    scene.tokens.find((token) => userId !== null && token.ownerId === userId) ??
    null;
  const camera = aspect > 0 && aspect < 1 ? narrowFraming(view.camera, aspect, focus) : view.camera;
  return camera ? `${camera.x} ${camera.y} ${camera.width} ${camera.height}` : undefined;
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

function worldPoint(svg: SVGSVGElement, event: ReactPointerEvent): Point | null {
  const matrix = svg.getScreenCTM();
  if (!matrix) {
    return null;
  }
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  return { x: point.x, y: point.y };
}

function grabbable(tokens: TokenEntity[], userId: string | null, at: Point) {
  return tokens.find(
    (token) =>
      userId !== null &&
      token.ownerId === userId &&
      !token.locked &&
      Math.hypot(token.x - at.x, token.y - at.y) <= token.size / 2,
  );
}

function TurnRuler({ initiative, scene }: { initiative: LiveInitiative; scene: TabletopScene }) {
  const index = initiative.combatants.findIndex((entry) => entry.id === initiative.currentId);
  const numbers = new Map(scene.tokens.map((token, at) => [token.id, at + 1]));
  return (
    <div
      className={styles.playerScreenRuler}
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
              className={styles.playerScreenMark}
              aria-current={entry.id === initiative.currentId ? "step" : undefined}
            >
              {number !== undefined && (
                <span className={styles.playerScreenMarkNumber}>{number}</span>
              )}
              <span className={styles.playerScreenMarkName}>{entry.name}</span>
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

function HandCard({
  view,
  userId,
  status,
  sheets,
}: {
  view: LiveView;
  userId: string | null;
  status: LiveStatus;
  sheets: SheetChoice;
}) {
  const { initiative, scene } = view;
  const current = initiative?.combatants.find((entry) => entry.id === initiative.currentId);
  const currentOwner = scene.tokens.find((token) => token.id === current?.tokenId)?.ownerId;
  const mine = scene.tokens.filter((token) => userId !== null && token.ownerId === userId);
  const title = !initiative
    ? "Fora de combate"
    : current && userId !== null && currentOwner === userId
      ? "Sua vez"
      : current
        ? `Vez de ${current.name}`
        : "Ordem de ação";

  return (
    <aside className={styles.playerScreenHand} aria-label="Ficha de mão">
      <PaperCard
        label="Ficha de mão"
        title={title}
        meta={
          initiative ? (
            <>
              Rodada <span className={styles.playerScreenRound}>{initiative.round}</span>
            </>
          ) : undefined
        }
      >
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
                    <b>{token.name}</b>
                    <span>
                      {token.locked
                        ? "Travado pelo mestre."
                        : view.ownTokensMovable
                          ? "Arraste no mapa para mover."
                          : "O mestre não liberou mover agora."}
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
      </PaperCard>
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

export function PlayerScreen({ target, userId, name, characters }: PlayerScreenProps) {
  const [clientId] = useState(() => crypto.randomUUID());
  const identity = useMemo(() => ({ clientId, name }), [clientId, name]);
  const refreshForge = useRefreshForge(target.tabletopId);
  const { view, status, point, requestMove } = useLiveReceiver(target, identity, {
    onForge: () => void refreshForge(),
  });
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
  const dragging = useRef<{ tokenId: string; pointerId: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const activeHeld = held && view && held.revision === view.revision ? held : null;
  const scene = useMemo(
    () => (view ? moveToken(view.scene, activeHeld) : null),
    [view, activeHeld],
  );

  if (!view || !scene) {
    return (
      <>
        <main className={styles.playerScreenScreen} data-waiting>
          <PageTitle title="Tela dos jogadores" />
          <SceneCanvas
            className={styles.playerScreenWaitingBoard}
            scene={EMPTY_SCENE}
            audience="players"
            label="Prancheta vazia"
            cover
          />
          <div className={styles.playerScreenWaiting} role="status">
            <h1>Aguardando a mesa</h1>
            <p>{STATUS_TEXT[status] ?? "Quando o mestre abrir a mesa, a cena aparece aqui."}</p>
            {status === "unauthorized" && (
              <Link
                to="/"
                state={{ from: location.pathname }}
                className={textButtonClass("manila")}
              >
                Entrar de novo
              </Link>
            )}
          </div>
        </main>
        {cube}
      </>
    );
  }

  const start = (event: ReactPointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    const at = svg && worldPoint(svg, event);
    const token = at && view.ownTokensMovable ? grabbable(scene.tokens, userId, at) : undefined;
    if (!token || !at) {
      return;
    }
    event.preventDefault();
    svg?.setPointerCapture(event.pointerId);
    dragging.current = { tokenId: token.id, pointerId: event.pointerId };
    setHeld({ tokenId: token.id, at: { x: token.x, y: token.y }, revision: view.revision });
  };

  const move = (event: ReactPointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    const at = svg && worldPoint(svg, event);
    if (!at) {
      return;
    }
    const drag = dragging.current;
    if (drag?.pointerId === event.pointerId) {
      setHeld({ tokenId: drag.tokenId, at, revision: view.revision });
      requestMove(scene.id, drag.tokenId, at, false);
      return;
    }
    point(at);
  };

  const end = (event: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragging.current;
    const svg = svgRef.current;
    const at = svg && worldPoint(svg, event);
    if (drag?.pointerId !== event.pointerId) {
      return;
    }
    dragging.current = null;
    if (at) {
      setHeld({ tokenId: drag.tokenId, at, revision: view.revision });
      requestMove(scene.id, drag.tokenId, at, true);
    }
  };

  const ear = (
    <button
      type="button"
      className={styles.playerScreenEar}
      aria-expanded={expanded}
      aria-controls="ficha-de-mao"
      onClick={() => setExpanded((open) => !open)}
    >
      {expanded ? "Recolher" : "Expandir"}
    </button>
  );

  return (
    <>
      <main className={styles.playerScreenScreen} data-expanded={expanded || undefined}>
        <PageTitle title="Tela dos jogadores" />
        <div ref={stageRef} className={styles.playerScreenStage}>
          <SceneCanvas
            ref={svgRef}
            className={styles.playerScreenBoard}
            scene={scene}
            audience="players"
            label={`Cena ${view.sceneNumber}, ${scene.name}`}
            objectImages={view.objectImages}
            framing={framingOf(view, scene, userId, aspect)}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onPointerLeave={() => point(null)}
          />
          <FullscreenButton />
          <p className={styles.playerScreenSceneTag}>
            <span className={styles.playerScreenNumber}>{view.sceneNumber}</span>
            {scene.name}
          </p>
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
          {!expanded && ear}
        </div>
        {view.initiative && <TurnRuler initiative={view.initiative} scene={scene} />}
        {expanded && (
          <div id="ficha-de-mao" className={styles.playerScreenHandSlot}>
            {ear}
            <div className={styles.playerScreenHandScroll}>
              <HandCard
                view={view}
                userId={userId}
                status={status}
                sheets={{ characters, chosenId, onChoose: setChosenId }}
              />
            </div>
          </div>
        )}
      </main>
      {cube}
    </>
  );
}
