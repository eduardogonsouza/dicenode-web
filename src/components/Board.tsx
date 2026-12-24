import type { TokenImage } from "@/hooks/tabletop/useTokenVariants";
import { IconBroadcast, IconPhoto, IconUser } from "@tabler/icons-react";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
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
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/utils/tabletop/model/limits";
import { clamp } from "@/utils/schema";
import { parseJson } from "@/utils/storage";
import { wheelPixels } from "@/utils/wheel";
import type { Audience, Draft, LibraryDrop, ToolId, ToolSettings, Viewport } from "@/types/editor";
import type { EntityRef, Point, TabletopScene, TokenDisplay } from "@/types/tabletop";
import { DraftLayer } from "@/components/DraftLayer";
import {
  beginGesture,
  findEntity,
  panView,
  pingOnTap,
  type Gesture,
  type GestureContext,
  type PointerSample,
} from "@/utils/tabletop/stage/gestures";
import { objectTransform } from "@/components/ObjectMark";
import { SceneCanvas } from "@/components/SceneCanvas";
import { tokenTransform, type SelectEntity } from "@/components/TokenMark";
import { SelectionBar, SelectionCard } from "@/components/SelectionBar";
import { TransformHandles } from "@/components/TransformHandles";
import {
  boundsOf,
  CORNERS,
  entityBox,
  type EntityPreview,
  type Handle,
} from "@/utils/tabletop/stage/transform";
import { panBy, viewBoxOf, zoomAt } from "@/utils/tabletop/stage/viewport";

const DRAG_THRESHOLD = 4;
const HANDLE_LIFT = 44;
export const LIBRARY_MIME = "application/x-dicenode-library";

const libraryDropSchema: z.ZodType<LibraryDrop> = z.object({
  kind: z.enum(["token", "object"]),
  id: z.string(),
});

interface BoardProps {
  scene: TabletopScene;
  displayScene?: TabletopScene;
  live: boolean;
  tool: ToolId;
  settings: ToolSettings;
  viewport: Viewport;
  selection: EntityRef[];
  objectImages: ReadonlyMap<string, string | null>;
  tokenImages?: ReadonlyMap<string, TokenImage>;
  glidingTokens?: ReadonlySet<string>;
  options?: ReactNode;
  marks?: ReactNode;
  selectionActions?: ReactNode;
  selectionCard?: ReactNode;
  onPing?: (point: Point) => void;
  onSketch?: GestureContext["sketch"];
  onHover?: (point: Point) => void;
  onRuler?: (ruler: { from: Point; to: Point } | null) => void;
  onSelectSame?: (ref: EntityRef) => void;
  onSelectDrawing?: (strokeId: string) => void;
  selectedDoorId?: string | null;
  onSelectDoor?: (doorId: string) => void;
  selectedTemplateId?: string | null;
  onSelectTemplate?: (templateId: string) => void;
  audience?: Audience;
  display?: TokenDisplay;
  onViewportChange: Dispatch<SetStateAction<Viewport>>;
  onSelect: (refs: EntityRef[]) => void;
  onSelectEntity: SelectEntity;
  onEdit: GestureContext["edit"];
  onDropFiles: (files: File[], point: Point) => void;
  onDropLibrary: (drop: LibraryDrop, point: Point) => void;
  onGoLive: () => void;
  onChooseMap: () => void;
  onPlaceToken: () => void;
  onPreview?: (sceneId: string, ref: EntityRef, point: Point | null) => void;
  tokenInit?: GestureContext["tokenInit"];
  onTokenPlaced?: GestureContext["onTokenPlaced"];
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

function handleTarget(target: EventTarget): Handle | null {
  const value =
    target instanceof Element && target.closest("[data-handle]")?.getAttribute("data-handle");
  return value === "rotate" || CORNERS.some((corner) => corner === value)
    ? (value as Handle)
    : null;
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
  displayScene = scene,
  live,
  tool,
  settings,
  viewport,
  selection,
  objectImages,
  tokenImages,
  glidingTokens,
  options,
  marks,
  selectionActions,
  selectionCard,
  onPing,
  onSketch,
  onHover,
  onRuler,
  onSelectSame,
  onSelectDrawing,
  selectedDoorId = null,
  onSelectDoor,
  selectedTemplateId = null,
  onSelectTemplate,
  audience = "master",
  display,
  onViewportChange,
  onSelect,
  onSelectEntity,
  onEdit,
  onDropFiles,
  onDropLibrary,
  onGoLive,
  onChooseMap,
  onPlaceToken,
  onPreview,
  tokenInit,
  onTokenPlaced,
}: BoardProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const activeRef = useRef<ActiveGesture | null>(null);
  const previews = useRef(new Map<string, { ref: EntityRef; preview: EntityPreview }>());
  const suppressClick = useRef(false);
  const touches = useRef(new Map<number, Point>());
  const pinch = useRef<{ distance: number; mid: Point } | null>(null);
  const space = useSpaceHeld();
  const [panning, setPanning] = useState(false);
  const [dropping, setDropping] = useState(false);
  const owner = `${scene.id}:${tool}`;
  const [owned, setOwned] = useState<OwnedDraft | null>(null);
  const draft = owned?.owner === owner ? owned.draft : null;
  const selectedIds = useMemo(() => new Set(selection.map((ref) => ref.id)), [selection]);
  const [only] = selection;
  const handled = selection.length === 1 && only ? findEntity(displayScene, only) : undefined;
  const selectedBoxes = selection.flatMap((ref) => {
    const entity = findEntity(displayScene, ref);
    return entity ? [entityBox(entity)] : [];
  });

  const setDraft = useCallback(
    (next: Draft | null) => setOwned(next && { owner, draft: next }),
    [owner],
  );

  const ruler = draft?.kind === "measure" ? { from: draft.from, to: draft.to } : null;
  const rulerKey = ruler ? `${ruler.from.x},${ruler.from.y},${ruler.to.x},${ruler.to.y}` : "";
  const sendRuler = useEffectEvent(() => onRuler?.(ruler));
  useEffect(() => {
    sendRuler();
  }, [rulerKey]);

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
    shiftKey: event.shiftKey,
  });

  const applyPreview = (ref: EntityRef, preview: EntityPreview | null) => {
    const entity = findEntity(scene, ref);
    const attribute = ref.kind === "token" ? "data-token-id" : "data-object-id";
    const node = svgRef.current?.querySelector<SVGGElement>(
      `[${attribute}="${CSS.escape(ref.id)}"]`,
    );
    if (!entity || !node) {
      return;
    }
    onPreview?.(scene.id, ref, preview && { x: preview.x, y: preview.y });
    const at = preview ?? entity;
    const base = ref.kind === "object" ? objectTransform(entity, at) : tokenTransform(at);
    const turn = (preview?.rotation ?? entity.rotation) - entity.rotation;
    const scale = `scale(${preview?.scaleX ?? 1}, ${preview?.scaleY ?? 1})`;
    node.style.transform = preview ? `${base} rotate(${turn}deg) ${scale}` : base;
    const handles = svgRef.current?.querySelector<SVGGElement>("[data-board-handles]");
    if (handles) {
      handles.style.visibility = preview ? "hidden" : "";
    }
  };

  const previewEntity = (ref: EntityRef, preview: EntityPreview | null) => {
    const key = `${ref.kind}:${ref.id}`;
    if (preview) {
      previews.current.set(key, { ref, preview });
    } else {
      previews.current.delete(key);
    }
    applyPreview(ref, preview);
  };

  useLayoutEffect(() => {
    previews.current.forEach(({ ref, preview }) => applyPreview(ref, preview));
  });

  const previewDrawing = (strokeId: string, delta: Point | null) => {
    const node = svgRef.current?.querySelector<SVGElement>(
      `[data-drawing-id="${CSS.escape(strokeId)}"]`,
    );
    if (node) {
      node.style.transform = delta ? `translate(${delta.x}px, ${delta.y}px)` : "";
    }
  };

  const previewTemplate = (templateId: string, delta: Point | null) => {
    svgRef.current
      ?.querySelectorAll<SVGElement>(`[data-template-id="${CSS.escape(templateId)}"]`)
      .forEach((node) => {
        node.style.transform = delta ? `translate(${delta.x}px, ${delta.y}px)` : "";
      });
  };

  const hideTemplate = (templateId: string, hidden: boolean) => {
    svgRef.current
      ?.querySelectorAll<SVGElement>(`[data-template-id="${CSS.escape(templateId)}"]`)
      .forEach((node) => {
        node.style.visibility = hidden ? "hidden" : "";
      });
  };

  const finishGesture = (cancelled: boolean, event?: PointerEvent<HTMLDivElement>) => {
    const active = activeRef.current;
    if (!active || (event && event.pointerId !== active.pointerId)) {
      return;
    }
    activeRef.current = null;
    setPanning(false);
    if (surfaceRef.current?.hasPointerCapture(active.pointerId)) {
      surfaceRef.current.releasePointerCapture(active.pointerId);
    }
    if (cancelled || !event) {
      active.gesture.cancel();
    } else {
      active.gesture.end(sample(event), active.moved);
    }
  };
  const cancelFromWindow = useEffectEvent(() => finishGesture(true));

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
      const { y: delta } = wheelPixels(event);
      const factor = Math.exp(-delta * (event.ctrlKey && event.deltaMode === 0 ? 0.01 : 0.0015));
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
      cancelFromWindow();
      setOwned(null);
    };
    const leave = () => cancelFromWindow();
    window.addEventListener("keydown", escape);
    window.addEventListener("blur", leave);
    return () => {
      window.removeEventListener("keydown", escape);
      window.removeEventListener("blur", leave);
    };
  }, []);

  const spread = () => {
    const [first, second] = [...touches.current.values()];
    if (!first || !second) {
      return null;
    }
    return {
      distance: Math.hypot(first.x - second.x, first.y - second.y),
      mid: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
    };
  };

  const startPinch = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch") {
      return false;
    }
    touches.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (touches.current.size !== 2) {
      return pinch.current !== null;
    }
    finishGesture(true);
    pinch.current = spread();
    return true;
  };

  const movePinch = (event: PointerEvent<HTMLDivElement>) => {
    if (!touches.current.has(event.pointerId)) {
      return false;
    }
    touches.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const previous = pinch.current;
    const next = spread();
    if (!previous || !next) {
      return previous !== null;
    }
    const before = worldPoint(previous.mid.x, previous.mid.y);
    const focus = worldPoint(next.mid.x, next.mid.y);
    if (before && focus && previous.distance > 0) {
      onViewportChange((current) =>
        panBy(zoomAt(current, focus, next.distance / previous.distance), {
          x: focus.x - before.x,
          y: focus.y - before.y,
        }),
      );
    }
    pinch.current = next;
    return true;
  };

  const endPinch = (event: PointerEvent<HTMLDivElement>) => {
    touches.current.delete(event.pointerId);
    if (touches.current.size < 2) {
      pinch.current = null;
    }
  };

  const startGesture = (event: PointerEvent<HTMLDivElement>) => {
    const fromOpenMenu =
      event.target instanceof Node && !event.currentTarget.contains(event.target);
    if (fromOpenMenu || startPinch(event)) {
      return;
    }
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
      tokenInit,
      onTokenPlaced,
      sketch: onSketch,
      drawing: onSelectDrawing && { select: onSelectDrawing, preview: previewDrawing },
      door: onSelectDoor && { selectedId: selectedDoorId, select: onSelectDoor },
      template: onSelectTemplate && {
        selectedId: selectedTemplateId,
        select: onSelectTemplate,
        preview: previewTemplate,
        hide: hideTemplate,
      },
    };
    const target = entityTarget(event.target);
    const toolGesture = () =>
      beginGesture(tool, context, {
        ...start,
        target,
        handle: handleTarget(event.target),
      });
    const pinging = !pan && event.altKey && onPing !== undefined;
    activeRef.current = {
      gesture: pan
        ? panView(context, start)
        : pinging
          ? pingOnTap(toolGesture(), start.world, onPing)
          : toolGesture(),
      pointerId: event.pointerId,
      origin: start.screen,
      moved: false,
      panning: pan || tool === "pan",
    };
    suppressClick.current = pan || pinging || tool !== "select";
    if (pan) {
      event.preventDefault();
    }
  };

  const moveGesture = (event: PointerEvent<HTMLDivElement>) => {
    if (movePinch(event)) {
      return;
    }
    if (event.pointerType === "mouse") {
      onHover?.(clampedPoint(event.clientX, event.clientY));
    }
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
    endPinch(event);
    finishGesture(false, event);
  };

  const cancelGesture = (event: PointerEvent<HTMLDivElement>) => {
    endPinch(event);
    finishGesture(true, event);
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
    <div className="h-full">
      <div
        ref={surfaceRef}
        className="relative h-full touch-none @container bg-bg data-[tool=pan]:cursor-grab [&:is([data-tool=token],[data-tool=fog],[data-tool=draw],[data-tool=erase],[data-tool=measure],[data-tool=door],[data-tool=template],[data-tool=stamp],[data-tool=text],[data-tool=shape])]:cursor-crosshair data-dropping:[outline:3px_dashed_var(--brand)] data-dropping:outline-offset-[-12px]"
        data-tool={tool}
        data-space={space.active || undefined}
        data-panning={panning || undefined}
        data-dropping={dropping || undefined}
        onPointerDown={startGesture}
        onPointerMove={moveGesture}
        onPointerUp={endGesture}
        onPointerCancel={cancelGesture}
        onLostPointerCapture={(event) => finishGesture(true, event)}
        onClickCapture={(event) => {
          if (suppressClick.current) {
            event.stopPropagation();
          }
          suppressClick.current = false;
        }}
        onContextMenu={(event) => event.preventDefault()}
        onDoubleClick={(event) => {
          const target = entityTarget(event.target);
          if (target && tool === "select") {
            onSelectSame?.(target);
          }
        }}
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
          className="block size-full select-none"
          scene={displayScene}
          audience={audience}
          display={display}
          label={`Mapa da cena ${scene.name}`}
          rulers
          framing={viewBoxOf(viewport)}
          zoom={viewport.zoom}
          selection={selectedIds}
          objectImages={objectImages}
          tokenImages={tokenImages}
          glidingTokens={glidingTokens}
          onSelect={onSelectEntity}
          overlay={
            <>
              {draft && <DraftLayer draft={draft} grid={scene.grid} zoom={viewport.zoom} />}
              {marks}
              {handled && !handled.locked && (
                <TransformHandles box={entityBox(handled)} zoom={viewport.zoom} />
              )}
            </>
          }
        />
        {isEmpty(scene) && (
          <div className="absolute inset-0 grid grid-cols-[minmax(0,44ch)] place-content-center pt-[calc(var(--bar)+24px)] pr-[calc(var(--tray-space)+16px)] pb-6 pl-[calc(var(--rail-space)+16px)] gap-1.5 justify-items-center text-center pointer-events-none in-data-compact:pt-[calc(var(--bar)+56px)] in-data-compact:pb-[88px] md:in-data-compact:pl-[calc(var(--edge)+16px)] md:in-[[data-compact]:not([data-dock-open])]:pr-[calc(var(--edge)+16px)] md:in-[[data-compact][data-dock-open]]:pr-[calc(var(--edge)+var(--dock-card-width)+20px)] [&_[data-text-button]]:mt-2.5 [&_[data-text-button]]:pointer-events-auto [&_h2]:m-0 [&_h2]:[font:800_var(--text-xl)/1.2_var(--font-sans)] [&_h2]:text-text [&_p]:m-0 [&_p]:text-balance [&_p]:[font:400_var(--text-md)/1.4_var(--font-sans)] [&_p]:text-muted max-md:px-4 max-md:in-data-dock-open:hidden">
            <h2>Cena em branco</h2>
            <p>Comece escolhendo a imagem do mapa ou pondo um token.</p>
            <div className="flex flex-wrap justify-center gap-x-(--space-2)">
              <Button tone="primary" data-board-chrome onClick={onChooseMap}>
                <IconPhoto aria-hidden="true" />
                Escolher imagem do mapa
              </Button>
              <Button data-board-chrome onClick={onPlaceToken}>
                <IconUser aria-hidden="true" />
                Pôr um token
              </Button>
            </div>
            <p className="pointer-coarse:hidden">Ou arraste uma imagem para cá.</p>
            {!live && (
              <Button tone="live" data-board-chrome onClick={onGoLive}>
                <IconBroadcast aria-hidden="true" />
                Mostrar esta cena aos jogadores
              </Button>
            )}
          </div>
        )}
        {selectionActions && selectedBoxes.length > 0 && !panning && (
          <SelectionBar
            canvas={svgRef}
            box={boundsOf(selectedBoxes)}
            lift={handled && !handled.locked ? HANDLE_LIFT : 0}
          >
            {selectionActions}
          </SelectionBar>
        )}
        {selectionCard && selectedBoxes.length > 0 && !panning && (
          <SelectionCard canvas={svgRef} box={boundsOf(selectedBoxes)}>
            {selectionCard}
          </SelectionCard>
        )}
        {options}
      </div>
    </div>
  );
}
