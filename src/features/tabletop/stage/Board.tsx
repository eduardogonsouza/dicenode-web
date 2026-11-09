import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type PointerEvent,
  type ReactNode,
  type SetStateAction,
} from "react";
import { Button } from "@/components/Button";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/features/tabletop/model/limits";
import { clamp } from "@/lib/schema";
import type { Draft, ToolId, ToolSettings, Viewport } from "@/types/editor";
import type { Point, TabletopScene, TokenEntity } from "@/types/tabletop";
import { DraftLayer } from "./DraftLayer";
import {
  beginGesture,
  panView,
  type Gesture,
  type GestureContext,
  type PointerSample,
} from "./gestures";
import { SceneCanvas } from "./SceneCanvas";
import { viewBoxOf, zoomAt } from "./viewport";
import styles from "./Stage.module.css";

const DRAG_THRESHOLD = 4;
const LINE_HEIGHT = 40;

interface BoardProps {
  scene: TabletopScene;
  live: boolean;
  tool: ToolId;
  settings: ToolSettings;
  viewport: Viewport;
  selectedTokenId: string | null;
  options?: ReactNode;
  onViewportChange: Dispatch<SetStateAction<Viewport>>;
  onSelectToken: (tokenId: string | null) => void;
  onEdit: GestureContext["edit"];
  onGoLive: () => void;
}

interface ActiveGesture {
  gesture: Gesture;
  pointerId: number;
  origin: Point;
  moved: boolean;
  panning: boolean;
}

interface OwnedDraft {
  owner: string;
  draft: Draft;
}

function isEmpty(scene: TabletopScene) {
  return (
    scene.background.imageDataUrl === null &&
    scene.tokens.length === 0 &&
    scene.objects.length === 0 &&
    scene.drawings.length === 0 &&
    scene.templates.length === 0 &&
    scene.doors.length === 0 &&
    scene.fog.strokes.length === 0 &&
    !scene.fog.baseHidden
  );
}

function isControl(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest("input, textarea, select, button, [role='button']") !== null)
  );
}

function translate({ x, y }: Point) {
  return `translate(${x}px, ${y}px)`;
}

function useSpaceHeld() {
  const held = useRef(false);
  const [active, setActive] = useState(false);
  useEffect(() => {
    const update = (event: KeyboardEvent, down: boolean) => {
      if (event.code !== "Space" || (down && isControl(event.target))) {
        return;
      }
      event.preventDefault();
      held.current = down;
      setActive(down);
    };
    const press = (event: KeyboardEvent) => update(event, true);
    const release = (event: KeyboardEvent) => update(event, false);
    window.addEventListener("keydown", press);
    window.addEventListener("keyup", release);
    return () => {
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup", release);
    };
  }, []);
  return { held, active };
}

export function Board({
  scene,
  live,
  tool,
  settings,
  viewport,
  selectedTokenId,
  options,
  onViewportChange,
  onSelectToken,
  onEdit,
  onGoLive,
}: BoardProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const activeRef = useRef<ActiveGesture | null>(null);
  const suppressClick = useRef(false);
  const space = useSpaceHeld();
  const [panning, setPanning] = useState(false);
  const owner = `${scene.id}:${tool}`;
  const [owned, setOwned] = useState<OwnedDraft | null>(null);
  const draft = owned?.owner === owner ? owned.draft : null;

  const setDraft = useCallback(
    (next: Draft | null) => setOwned(next && { owner, draft: next }),
    [owner],
  );

  const worldPoint = useCallback((clientX: number, clientY: number): Point | null => {
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) {
      return null;
    }
    const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    return { x: point.x, y: point.y };
  }, []);

  const sample = (event: PointerEvent<HTMLDivElement>): PointerSample => {
    const world = worldPoint(event.clientX, event.clientY) ?? { x: 0, y: 0 };
    return {
      world: { x: clamp(world.x, 0, WORLD_WIDTH), y: clamp(world.y, 0, WORLD_HEIGHT) },
      screen: { x: event.clientX, y: event.clientY },
      altKey: event.altKey,
    };
  };

  const previewToken = (token: TokenEntity, point: Point | null) => {
    const node = svgRef.current?.querySelector<SVGGElement>(
      `[data-token-id="${CSS.escape(token.id)}"]`,
    );
    if (node) {
      node.style.transform = translate(point ?? token);
    }
  };

  const finish = useCallback((active: ActiveGesture) => {
    activeRef.current = null;
    setPanning(false);
    if (surfaceRef.current?.hasPointerCapture(active.pointerId)) {
      surfaceRef.current.releasePointerCapture(active.pointerId);
    }
  }, []);

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) {
      return;
    }
    const zoom = (event: WheelEvent) => {
      event.preventDefault();
      const focus = worldPoint(event.clientX, event.clientY);
      if (!focus) {
        return;
      }
      const delta = event.deltaMode === 1 ? event.deltaY * LINE_HEIGHT : event.deltaY;
      const factor = Math.exp(-delta * (event.ctrlKey ? 0.01 : 0.0015));
      onViewportChange((current) => zoomAt(current, focus, factor));
    };
    surface.addEventListener("wheel", zoom, { passive: false });
    return () => surface.removeEventListener("wheel", zoom);
  }, [onViewportChange, worldPoint]);

  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }
      const active = activeRef.current;
      if (active) {
        finish(active);
        active.gesture.cancel();
      }
      setOwned(null);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [finish]);

  const startGesture = (event: PointerEvent<HTMLDivElement>) => {
    const pan = event.button === 1 || event.button === 2 || space.held.current;
    if (activeRef.current || !event.isPrimary || (event.button !== 0 && !pan)) {
      return;
    }
    if (event.target instanceof Element && event.target.closest("[data-board-chrome]")) {
      return;
    }
    const start = sample(event);
    const context: GestureContext = {
      scene,
      settings,
      viewport,
      pixelsPerUnit: svgRef.current?.getScreenCTM()?.a ?? 1,
      edit: onEdit,
      select: onSelectToken,
      setDraft,
      setViewport: onViewportChange,
      previewToken,
    };
    const tokenId =
      event.target instanceof Element
        ? (event.target.closest("[data-token-id]")?.getAttribute("data-token-id") ?? null)
        : null;
    activeRef.current = {
      gesture: pan ? panView(context, start) : beginGesture(tool, context, { ...start, tokenId }),
      pointerId: event.pointerId,
      origin: start.screen,
      moved: false,
      panning: pan || tool === "pan" || (tool === "select" && tokenId === null),
    };
    suppressClick.current = pan || tool !== "select";
    if (pan) {
      event.preventDefault();
    }
  };

  const moveGesture = (event: PointerEvent<HTMLDivElement>) => {
    const active = activeRef.current;
    if (!active || event.pointerId !== active.pointerId) {
      return;
    }
    const current = sample(event);
    if (!active.moved) {
      const travelled = Math.hypot(
        current.screen.x - active.origin.x,
        current.screen.y - active.origin.y,
      );
      if (travelled < DRAG_THRESHOLD) {
        return;
      }
      active.moved = true;
      suppressClick.current = true;
      surfaceRef.current?.setPointerCapture(event.pointerId);
      setPanning(active.panning);
    }
    active.gesture.move(current);
  };

  const endGesture = (event: PointerEvent<HTMLDivElement>) => {
    const active = activeRef.current;
    if (!active || event.pointerId !== active.pointerId) {
      return;
    }
    finish(active);
    active.gesture.end(sample(event), active.moved);
  };

  const cancelGesture = (event: PointerEvent<HTMLDivElement>) => {
    const active = activeRef.current;
    if (active && event.pointerId === active.pointerId) {
      finish(active);
      active.gesture.cancel();
    }
  };

  return (
    <div className={styles.folder}>
      <div
        ref={surfaceRef}
        className={styles.board}
        data-tool={tool}
        data-space={space.active || undefined}
        data-panning={panning || undefined}
        onPointerDown={startGesture}
        onPointerMove={moveGesture}
        onPointerUp={endGesture}
        onPointerCancel={cancelGesture}
        onClickCapture={(event) => {
          if (suppressClick.current) {
            event.stopPropagation();
          }
          suppressClick.current = false;
        }}
        onContextMenu={(event) => event.preventDefault()}
      >
        <SceneCanvas
          ref={svgRef}
          className={styles.canvas}
          scene={scene}
          audience="master"
          label={`Mapa da cena ${scene.name}`}
          rulers
          framing={viewBoxOf(viewport)}
          selectedTokenId={selectedTokenId}
          onSelectToken={onSelectToken}
          overlay={draft && <DraftLayer draft={draft} grid={scene.grid} zoom={viewport.zoom} />}
        />
        {isEmpty(scene) && (
          <div className={styles.empty}>
            <h3>Cena em branco</h3>
            <p>
              <kbd>T</kbd> coloca um token, <kbd>F</kbd> pinta a névoa, <kbd>P</kbd> risca o mapa.
            </p>
            {!live && (
              <Button tone="live" data-board-chrome onClick={onGoLive}>
                Pôr esta cena no ar
              </Button>
            )}
          </div>
        )}
        {options}
      </div>
    </div>
  );
}
