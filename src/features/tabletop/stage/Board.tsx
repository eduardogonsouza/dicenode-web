import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type Dispatch,
  type PointerEvent,
  type ReactNode,
  type SetStateAction,
} from "react";
import { z } from "zod";
import { Button } from "@/components/Button";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/features/tabletop/model/limits";
import { clamp } from "@/lib/schema";
import { parseJson } from "@/lib/storage";
import type { Draft, LibraryDrop, ToolId, ToolSettings, Viewport } from "@/types/editor";
import type { EntityRef, Point, TabletopScene } from "@/types/tabletop";
import { DraftLayer } from "./DraftLayer";
import {
  beginGesture,
  findEntity,
  panView,
  type Gesture,
  type GestureContext,
  type PointerSample,
} from "./gestures";
import { objectTransform } from "./ObjectMark";
import { SceneCanvas } from "./SceneCanvas";
import { tokenTransform, type SelectEntity } from "./TokenMark";
import { viewBoxOf, zoomAt } from "./viewport";
import styles from "./Stage.module.css";

const DRAG_THRESHOLD = 4;
const LINE_HEIGHT = 40;
export const LIBRARY_MIME = "application/x-dicenode-library";

const libraryDropSchema: z.ZodType<LibraryDrop> = z.object({
  kind: z.enum(["token", "object"]),
  id: z.string(),
});

interface BoardProps {
  scene: TabletopScene;
  live: boolean;
  tool: ToolId;
  settings: ToolSettings;
  viewport: Viewport;
  selection: EntityRef[];
  objectImages: ReadonlyMap<string, string | null>;
  options?: ReactNode;
  onViewportChange: Dispatch<SetStateAction<Viewport>>;
  onSelect: (refs: EntityRef[]) => void;
  onSelectEntity: SelectEntity;
  onEdit: GestureContext["edit"];
  onDropFiles: (files: File[], point: Point) => void;
  onDropLibrary: (drop: LibraryDrop, point: Point) => void;
  onGoLive: () => void;
  onPreview?: (sceneId: string, ref: EntityRef, point: Point | null) => void;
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

function entityTarget(target: EventTarget): EntityRef | null {
  if (!(target instanceof Element)) {
    return null;
  }
  const node = target.closest("[data-token-id], [data-object-id]");
  const tokenId = node?.getAttribute("data-token-id");
  const objectId = node?.getAttribute("data-object-id");
  if (tokenId) {
    return { kind: "token", id: tokenId };
  }
  return objectId ? { kind: "object", id: objectId } : null;
}

function readLibraryDrop(event: DragEvent): LibraryDrop | null {
  return parseJson(event.dataTransfer.getData(LIBRARY_MIME), libraryDropSchema);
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
  selection,
  objectImages,
  options,
  onViewportChange,
  onSelect,
  onSelectEntity,
  onEdit,
  onDropFiles,
  onDropLibrary,
  onGoLive,
  onPreview,
}: BoardProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const activeRef = useRef<ActiveGesture | null>(null);
  const suppressClick = useRef(false);
  const space = useSpaceHeld();
  const [panning, setPanning] = useState(false);
  const [dropping, setDropping] = useState(false);
  const owner = `${scene.id}:${tool}`;
  const [owned, setOwned] = useState<OwnedDraft | null>(null);
  const draft = owned?.owner === owner ? owned.draft : null;
  const selectedIds = useMemo(() => new Set(selection.map((ref) => ref.id)), [selection]);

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

  const clampedPoint = (clientX: number, clientY: number): Point => {
    const world = worldPoint(clientX, clientY) ?? { x: 0, y: 0 };
    return { x: clamp(world.x, 0, WORLD_WIDTH), y: clamp(world.y, 0, WORLD_HEIGHT) };
  };

  const sample = (event: PointerEvent<HTMLDivElement>): PointerSample => ({
    world: clampedPoint(event.clientX, event.clientY),
    screen: { x: event.clientX, y: event.clientY },
    altKey: event.altKey,
  });

  const previewEntity = (ref: EntityRef, point: Point | null) => {
    const entity = findEntity(scene, ref);
    const attribute = ref.kind === "token" ? "data-token-id" : "data-object-id";
    const node = svgRef.current?.querySelector<SVGGElement>(
      `[${attribute}="${CSS.escape(ref.id)}"]`,
    );
    if (!entity || !node) {
      return;
    }
    onPreview?.(scene.id, ref, point);
    const at = point ?? entity;
    node.style.transform =
      "rotation" in entity && ref.kind === "object"
        ? objectTransform(entity, at)
        : tokenTransform(at);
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
      if (event.target instanceof Element && event.target.closest("[data-board-chrome]")) {
        return;
      }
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
      selection,
      edit: onEdit,
      select: onSelect,
      setDraft,
      setViewport: onViewportChange,
      previewEntity,
    };
    const target = entityTarget(event.target);
    activeRef.current = {
      gesture: pan
        ? panView(context, start)
        : beginGesture(tool, context, { ...start, target, shiftKey: event.shiftKey }),
      pointerId: event.pointerId,
      origin: start.screen,
      moved: false,
      panning: pan || tool === "pan",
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

  const acceptsDrop = (event: DragEvent) =>
    event.dataTransfer.types.includes("Files") || event.dataTransfer.types.includes(LIBRARY_MIME);

  const drop = (event: DragEvent<HTMLDivElement>) => {
    setDropping(false);
    if (!acceptsDrop(event)) {
      return;
    }
    event.preventDefault();
    const point = clampedPoint(event.clientX, event.clientY);
    const library = readLibraryDrop(event);
    if (library) {
      onDropLibrary(library, point);
      return;
    }
    const files = [...event.dataTransfer.files];
    if (files.length > 0) {
      onDropFiles(files, point);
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
        data-dropping={dropping || undefined}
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
        onDragOver={(event) => {
          if (acceptsDrop(event)) {
            event.preventDefault();
            setDropping(true);
          }
        }}
        onDragLeave={(event) => {
          if (event.currentTarget === event.target) {
            setDropping(false);
          }
        }}
        onDrop={drop}
      >
        <SceneCanvas
          ref={svgRef}
          className={styles.canvas}
          scene={scene}
          audience="master"
          label={`Mapa da cena ${scene.name}`}
          rulers
          framing={viewBoxOf(viewport)}
          selection={selectedIds}
          objectImages={objectImages}
          onSelect={onSelectEntity}
          overlay={draft && <DraftLayer draft={draft} grid={scene.grid} zoom={viewport.zoom} />}
        />
        {isEmpty(scene) && (
          <div className={styles.empty}>
            <h3>Cena em branco</h3>
            <p className={styles.pointerHint}>Solte uma imagem aqui para virar o mapa.</p>
            <p className={styles.pointerHint}>
              <kbd>T</kbd> coloca um token, <kbd>F</kbd> pinta a névoa, <kbd>P</kbd> risca o mapa.
            </p>
            <p className={styles.touchHint}>
              O mapa entra pelo painel Cena. Tokens, névoa e traços ficam na barra de baixo.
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
