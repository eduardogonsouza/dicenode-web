import { findScene } from "@/utils/tabletop/model/document";
import {
  addObject,
  moveEntities,
  placeStamp,
  placeText,
  shapeObject,
  type EntityMove,
} from "@/utils/tabletop/model/entities";
import { withGroups } from "@/utils/tabletop/model/groups";
import { MAX_POINTS_PER_STROKE } from "@/utils/tabletop/model/limits";
import { snapCellCenter, snapToGrid } from "@/utils/tabletop/model/geometry";
import { moveDrawing } from "@/utils/tabletop/model/drawings";
import {
  addDoor,
  addDrawStroke,
  addFogStroke,
  addTemplate,
  clampTemplateDelta,
  moveDoorPoints,
  moveTemplate,
  moveTemplatePoints,
  placeToken,
  toggleDoor,
  toggleDoorFlag,
} from "@/utils/tabletop/model/operations";
import { createPatchObjectCommand, createPatchTokenCommand } from "@/utils/tabletop/model/commands";
import { eraseDrawings } from "@/utils/tabletop/model/erase";
import { stampLabel } from "@/utils/tabletop/stamps/catalog";
import { createId } from "@/utils/id";
import type { Draft, ToolId, ToolSettings, Viewport } from "@/types/editor";
import type {
  AreaTemplate,
  DrawStroke,
  EntityRef,
  FogStroke,
  ObjectEntity,
  Point,
  ReversibleDocumentCommand,
  Segment,
  TabletopDocument,
  TabletopScene,
  TokenEntity,
} from "@/types/tabletop";
import { canvasTheme } from "./canvasTheme";
import {
  boundsOf,
  distance,
  distanceToSegment,
  pointInTemplate,
  pointOnTemplateBorder,
} from "./shapes";
import {
  entityBox,
  keepsRatio,
  patchOf,
  previewOf,
  resizeBox,
  rotateBox,
  type EntityPreview,
  type Handle,
} from "./transform";
import { panBy } from "./viewport";

const DOOR_HIT_PIXELS = 16;
const TEMPLATE_BORDER_PIXELS = 16;
const PLACING_TOOLS: ReadonlySet<ToolId> = new Set(["token", "stamp", "text", "shape"]);
const DRAW_STEP = 2;
export const MAX_SKETCH_POINTS = 2_000;

export interface PointerSample {
  world: Point;
  screen: Point;
  altKey: boolean;
  shiftKey: boolean;
}

interface GestureStart extends PointerSample {
  target: EntityRef | null;
  handle: Handle | null;
}

export interface Sketch {
  points: Point[];
  color: string;
  size: number;
}

export interface GestureContext {
  scene: TabletopScene;
  settings: ToolSettings;
  viewport: Viewport;
  pixelsPerUnit: number;
  selection: readonly EntityRef[];
  edit: (build: (document: TabletopDocument) => ReversibleDocumentCommand | null) => void;
  select: (refs: EntityRef[]) => void;
  setDraft: (draft: Draft | null) => void;
  setViewport: (viewport: Viewport) => void;
  previewEntity: (ref: EntityRef, preview: EntityPreview | null) => void;
  tokenInit?: () => Partial<TokenEntity>;
  onTokenPlaced?: (tokenId: string) => void;
  sketch?: (sketch: Sketch) => void;
  drawing?: DrawingControls;
  door?: DoorControls;
  template?: TemplateControls;
}

export interface DrawingControls {
  select: (strokeId: string) => void;
  preview: (strokeId: string, delta: Point | null) => void;
}

export interface DoorControls {
  selectedId: string | null;
  select: (doorId: string) => void;
}

export interface TemplateControls {
  selectedId: string | null;
  select: (templateId: string) => void;
  preview: (templateId: string, delta: Point | null) => void;
  hide: (templateId: string, hidden: boolean) => void;
}

type Door = TabletopScene["doors"][number];

export interface Gesture {
  move: (sample: PointerSample) => void;
  end: (sample: PointerSample, moved: boolean) => void;
  cancel: () => void;
}

type Entity = TokenEntity | ObjectEntity;

const IDLE: Gesture = { move: () => undefined, end: () => undefined, cancel: () => undefined };

export function findEntity(scene: TabletopScene, ref: EntityRef): Entity | undefined {
  const list: Entity[] = ref.kind === "token" ? scene.tokens : scene.objects;
  return list.find((entity) => entity.id === ref.id);
}

export function sameKind(scene: TabletopScene, ref: EntityRef): EntityRef[] {
  if (ref.kind === "token") {
    const source = scene.tokens.find((token) => token.id === ref.id);
    const key = source && (source.creatureId ?? source.libraryId);
    return key
      ? scene.tokens
          .filter((token) => (token.creatureId ?? token.libraryId) === key)
          .map((token) => ({ kind: "token", id: token.id }))
      : [ref];
  }
  const source = scene.objects.find((object) => object.id === ref.id);
  return source
    ? scene.objects
        .filter((object) => object.libraryId === source.libraryId && object.icon === source.icon)
        .map((object) => ({ kind: "object", id: object.id }))
    : [ref];
}

export function sameRef(left: EntityRef, right: EntityRef) {
  return left.kind === right.kind && left.id === right.id;
}

function snapping(context: GestureContext, sample: PointerSample) {
  return context.scene.grid.visible && !sample.altKey;
}

function cellCenter(context: GestureContext, sample: PointerSample): Point {
  const { grid } = context.scene;
  return snapping(context, sample) ? snapCellCenter(sample.world, grid.size, grid) : sample.world;
}

function gridCorner(context: GestureContext, sample: PointerSample): Point {
  return snapping(context, sample) && context.scene.grid.kind === "square"
    ? snapToGrid(sample.world, context.scene.grid.size)
    : sample.world;
}

function hitDrawing(context: GestureContext, at: Point): DrawStroke | undefined {
  const reach = DOOR_HIT_PIXELS / context.pixelsPerUnit;
  return context.scene.drawings.findLast((stroke) =>
    stroke.points.some(
      (point, index) =>
        distanceToSegment(at, point, stroke.points[index + 1] ?? point) <= stroke.size / 2 + reach,
    ),
  );
}

function hitDoor(context: GestureContext, at: Point): Door | undefined {
  const reach = DOOR_HIT_PIXELS / context.pixelsPerUnit;
  return context.scene.doors.findLast(
    (door) => distanceToSegment(at, door.points[0], door.points[1]) <= reach,
  );
}

function hitTemplate(context: GestureContext, at: Point): AreaTemplate | undefined {
  return context.scene.templates.findLast((template) => pointInTemplate(template, at));
}

function hitTemplateBorder(context: GestureContext, at: Point): AreaTemplate | undefined {
  const tolerance = TEMPLATE_BORDER_PIXELS / context.pixelsPerUnit;
  return context.scene.templates.findLast((template) =>
    pointOnTemplateBorder(template, at, tolerance),
  );
}

function grabTemplateHandle(context: GestureContext, at: Point): AreaTemplate | null {
  const template = context.scene.templates.find(({ id }) => id === context.template?.selectedId);
  if (!template) {
    return null;
  }
  const reach = (DOOR_HIT_PIXELS * 1.5) / context.pixelsPerUnit;
  return distance(template.points[1], at) <= reach ? template : null;
}

function dragTemplateHandle(
  context: GestureContext,
  template: AreaTemplate,
  controls: TemplateControls,
): Gesture {
  let target = template.points[1];
  const restore = () => {
    controls.hide(template.id, false);
    context.setDraft(null);
  };
  return {
    move(sample) {
      target = sample.world;
      controls.hide(template.id, true);
      context.setDraft({
        kind: "template",
        template: { ...template, points: [template.points[0], target] },
      });
    },
    end(_sample, moved) {
      restore();
      if (moved && distance(template.points[0], target) >= context.scene.grid.size / 4) {
        context.edit((document) =>
          moveTemplatePoints(document, context.scene.id, template.id, [template.points[0], target]),
        );
      }
    },
    cancel: restore,
  };
}

function dragTemplate(
  context: GestureContext,
  start: PointerSample,
  template: AreaTemplate,
  controls: TemplateControls,
): Gesture {
  let delta: Point = { x: 0, y: 0 };
  return {
    move(sample) {
      delta = clampTemplateDelta(template.points, {
        x: sample.world.x - start.world.x,
        y: sample.world.y - start.world.y,
      });
      controls.preview(template.id, delta);
    },
    end(_sample, moved) {
      controls.preview(template.id, null);
      controls.select(template.id);
      if (moved) {
        context.edit((document) => moveTemplate(document, context.scene.id, template.id, delta));
      }
    },
    cancel: () => controls.preview(template.id, null),
  };
}

function grabDoorEnd(context: GestureContext, at: Point) {
  const door = context.scene.doors.find(({ id }) => id === context.door?.selectedId);
  if (!door) {
    return null;
  }
  const reach = (DOOR_HIT_PIXELS * 1.5) / context.pixelsPerUnit;
  const end = door.points.findIndex((point) => distance(point, at) <= reach);
  return end === -1 ? null : { door, end };
}

function dragDoorEnd(context: GestureContext, door: Door, end: number): Gesture {
  let points: Segment = door.points;
  return {
    move(sample) {
      const tip = gridCorner(context, sample);
      points = end === 0 ? [tip, door.points[1]] : [door.points[0], tip];
      context.setDraft({ kind: "door", points });
    },
    end(_sample, moved) {
      context.setDraft(null);
      if (moved && distance(points[0], points[1]) >= context.scene.grid.size / 2) {
        context.edit((document) => moveDoorPoints(document, context.scene.id, door.id, points));
      }
    },
    cancel: () => context.setDraft(null),
  };
}

function tapDoor(door: Door, controls: DoorControls): Gesture {
  return {
    move: () => undefined,
    end(_sample, moved) {
      if (!moved) {
        controls.select(door.id);
      }
    },
    cancel: () => undefined,
  };
}

function dragDrawing(
  context: GestureContext,
  start: PointerSample,
  stroke: DrawStroke,
  drawing: DrawingControls,
): Gesture {
  let delta: Point = { x: 0, y: 0 };
  return {
    move(sample) {
      delta = { x: sample.world.x - start.world.x, y: sample.world.y - start.world.y };
      drawing.preview(stroke.id, delta);
    },
    end(_sample, moved) {
      drawing.preview(stroke.id, null);
      drawing.select(stroke.id);
      if (moved) {
        context.edit((document) => moveDrawing(document, context.scene.id, stroke.id, delta));
      }
    },
    cancel: () => drawing.preview(stroke.id, null),
  };
}

export function panView(context: GestureContext, start: PointerSample): Gesture {
  const origin = context.viewport;
  const follow = (sample: PointerSample) =>
    context.setViewport(
      panBy(origin, {
        x: (sample.screen.x - start.screen.x) / context.pixelsPerUnit,
        y: (sample.screen.y - start.screen.y) / context.pixelsPerUnit,
      }),
    );
  return { move: follow, end: follow, cancel: () => context.setViewport(origin) };
}

function dragEntities(context: GestureContext, start: PointerSample, anchor: EntityRef): Gesture {
  const inSelection = context.selection.some((ref) => sameRef(ref, anchor));
  const held = inSelection ? context.selection : withGroups(context.scene, [anchor]);
  const moving = held.flatMap((ref) => {
    const entity = findEntity(context.scene, ref);
    return entity && !entity.locked ? [{ ref, entity }] : [];
  });
  let delta: Point = { x: 0, y: 0 };
  const restore = () => moving.forEach(({ ref }) => context.previewEntity(ref, null));
  return {
    move(sample) {
      delta = { x: sample.world.x - start.world.x, y: sample.world.y - start.world.y };
      moving.forEach(({ ref, entity }) =>
        context.previewEntity(ref, { x: entity.x + delta.x, y: entity.y + delta.y }),
      );
    },
    end(sample, moved) {
      restore();
      const leadRef = (moving.find(({ ref }) => sameRef(ref, anchor)) ?? moving[0])?.ref;
      if (!moved || !leadRef) {
        return;
      }
      const snap = snapping(context, sample);
      context.edit((document) => {
        const scene = findScene(document, context.scene.id);
        const now = scene
          ? moving.flatMap(({ ref }) => {
              const entity = findEntity(scene, ref);
              return entity ? [{ ref, entity }] : [];
            })
          : [];
        const lead = now.find(({ ref }) => sameRef(ref, leadRef));
        if (!scene || !lead) {
          return null;
        }
        const target = { x: lead.entity.x + delta.x, y: lead.entity.y + delta.y };
        const snapped =
          "size" in lead.entity && snap
            ? snapCellCenter(target, lead.entity.size, scene.grid)
            : target;
        const shift = { x: snapped.x - lead.entity.x, y: snapped.y - lead.entity.y };
        const moves: EntityMove[] = now.map(({ ref, entity }) => ({
          ...ref,
          x: entity.x + shift.x,
          y: entity.y + shift.y,
        }));
        return moveEntities(document, scene.id, moves);
      });
    },
    cancel: restore,
  };
}

function transformEntity(context: GestureContext, ref: EntityRef, handle: Handle): Gesture {
  const entity = findEntity(context.scene, ref);
  if (!entity || entity.locked) {
    return IDLE;
  }
  const from = entityBox(entity);
  const step = context.scene.grid.visible ? context.scene.grid.size / 2 : null;
  let to = from;
  return {
    move(sample) {
      to =
        handle === "rotate"
          ? rotateBox(from, sample.world, !sample.altKey)
          : resizeBox(from, handle, sample.world, keepsRatio(entity), sample.altKey ? null : step);
      context.previewEntity(ref, previewOf(from, to));
    },
    end(_sample, moved) {
      context.previewEntity(ref, null);
      if (!moved) {
        return;
      }
      const patch = patchOf(entity, to);
      context.edit((document) =>
        ref.kind === "token"
          ? createPatchTokenCommand(document, context.scene.id, ref.id, patch)
          : createPatchObjectCommand(document, context.scene.id, ref.id, patch),
      );
    },
    cancel: () => context.previewEntity(ref, null),
  };
}

function insideBox(box: ReturnType<typeof boundsOf>, { x, y }: Point) {
  return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
}

function marquee(context: GestureContext, start: GestureStart): Gesture {
  let to = start.world;
  return {
    move(sample) {
      to = sample.world;
      context.setDraft({ kind: "marquee", from: start.world, to });
    },
    end(_sample, moved) {
      context.setDraft(null);
      if (!moved) {
        if (!start.shiftKey) {
          context.select([]);
        }
        return;
      }
      const box = boundsOf(start.world, to);
      const caught = withGroups(
        context.scene,
        [
          ...context.scene.tokens.map((entity) => ({ kind: "token" as const, entity })),
          ...context.scene.objects.map((entity) => ({ kind: "object" as const, entity })),
        ]
          .filter(({ entity }) => insideBox(box, entity))
          .map(({ kind, entity }) => ({ kind, id: entity.id })),
      );
      const kept = start.shiftKey
        ? context.selection.filter((ref) => !caught.some((other) => sameRef(ref, other)))
        : [];
      context.select([...kept, ...caught]);
    },
    cancel: () => context.setDraft(null),
  };
}

function select(context: GestureContext, start: GestureStart): Gesture {
  const doorEnd = grabDoorEnd(context, start.world);
  if (doorEnd) {
    return dragDoorEnd(context, doorEnd.door, doorEnd.end);
  }
  const templateHandle = grabTemplateHandle(context, start.world);
  if (templateHandle && context.template) {
    return dragTemplateHandle(context, templateHandle, context.template);
  }
  const entity = start.target && findEntity(context.scene, start.target);
  if (start.target && entity) {
    return entity.locked ? IDLE : dragEntities(context, start, start.target);
  }
  const stroke = context.drawing && hitDrawing(context, start.world);
  if (stroke && context.drawing) {
    return dragDrawing(context, start, stroke, context.drawing);
  }
  const door = context.door && hitDoor(context, start.world);
  if (door && context.door) {
    return tapDoor(door, context.door);
  }
  const area = context.template && hitTemplate(context, start.world);
  if (area && context.template) {
    return dragTemplate(context, start, area, context.template);
  }
  return marquee(context, start);
}

function placeTokenAt(context: GestureContext): Gesture {
  return {
    move: () => undefined,
    end(sample) {
      const point = cellCenter(context, sample);
      const tokenId = createId("token");
      context.edit((document) =>
        placeToken(
          document,
          context.scene.id,
          point,
          canvasTheme.chalk,
          tokenId,
          context.tokenInit?.(),
        ),
      );
      context.select([{ kind: "token", id: tokenId }]);
      context.onTokenPlaced?.(tokenId);
    },
    cancel: () => undefined,
  };
}

function placeStampAt(context: GestureContext): Gesture {
  return {
    move: () => undefined,
    end(sample) {
      const { stampIcon, stampColor } = context.settings;
      const objectId = createId("object");
      const stamp = { icon: stampIcon, label: stampLabel(stampIcon), color: stampColor };
      context.edit((document) =>
        placeStamp(document, context.scene.id, stamp, cellCenter(context, sample), objectId),
      );
      context.select([{ kind: "object", id: objectId }]);
    },
    cancel: () => undefined,
  };
}

function placeTextAt(context: GestureContext): Gesture {
  return {
    move: () => undefined,
    end(sample) {
      const { mapText, textSize, textColor } = context.settings;
      if (!mapText.trim()) {
        return;
      }
      const objectId = createId("object");
      context.edit((document) =>
        placeText(
          document,
          context.scene.id,
          { text: mapText, size: textSize, color: textColor },
          sample.world,
          objectId,
        ),
      );
      context.select([{ kind: "object", id: objectId }]);
    },
    cancel: () => undefined,
  };
}

function drawShape(context: GestureContext, start: PointerSample): Gesture {
  const { shapeKind, shapeColor, shapeFill } = context.settings;
  const objectId = createId("object");
  const build = (to: Point) =>
    shapeObject(shapeKind, start.world, to, { color: shapeColor, fill: shapeFill }, objectId);
  return {
    move: (sample) => context.setDraft({ kind: "shape", object: build(sample.world) }),
    end(sample, moved) {
      context.setDraft(null);
      if (!moved) {
        return;
      }
      const object = build(sample.world);
      context.edit((document) => addObject(document, context.scene.id, object));
      context.select([{ kind: "object", id: objectId }]);
    },
    cancel: () => context.setDraft(null),
  };
}

function paintFog(context: GestureContext, start: PointerSample): Gesture {
  const { fogMode, fogShape, fogSize } = context.settings;
  const base = { id: createId("fog"), mode: fogMode, shape: fogShape, size: fogSize };
  let points = [start.world];
  const stroke = (): FogStroke => ({ ...base, points });
  context.setDraft({ kind: "fog", stroke: stroke() });
  return {
    move(sample) {
      if (fogShape !== "brush") {
        points = [start.world, sample.world];
      } else if (
        points.length < MAX_POINTS_PER_STROKE &&
        distance(points[points.length - 1] ?? start.world, sample.world) >= fogSize / 8
      ) {
        points = [...points, sample.world];
      }
      context.setDraft({ kind: "fog", stroke: stroke() });
    },
    end(_sample, moved) {
      context.setDraft(null);
      if (fogShape !== "brush" && !moved) {
        return;
      }
      context.edit((document) => addFogStroke(document, context.scene.id, stroke()));
    },
    cancel: () => context.setDraft(null),
  };
}

function straightLine(from: Point, to: Point): Point[] {
  const steps = Math.min(
    MAX_POINTS_PER_STROKE - 1,
    Math.max(1, Math.ceil(distance(from, to) / DRAW_STEP)),
  );
  return Array.from({ length: steps + 1 }, (_, index) => ({
    x: from.x + ((to.x - from.x) * index) / steps,
    y: from.y + ((to.y - from.y) * index) / steps,
  }));
}

function thinned(points: Point[], limit: number): Point[] {
  const every = Math.ceil(points.length / limit);
  return every <= 1 ? points : points.filter((_, index) => index % every === 0);
}

function draw(context: GestureContext, start: PointerSample): Gesture {
  const { drawColor: color, drawSize: size, drawMode } = context.settings;
  let points = [start.world];
  let straight = false;
  const preview = () => context.setDraft({ kind: "draw", points, color, size });
  preview();
  return {
    move(sample) {
      straight = sample.shiftKey;
      const last = points[points.length - 1] ?? start.world;
      if (straight) {
        points = [start.world, sample.world];
        preview();
      } else if (
        points.length < MAX_POINTS_PER_STROKE &&
        distance(last, sample.world) >= DRAW_STEP
      ) {
        points = [...points, sample.world];
        preview();
      }
    },
    end() {
      context.setDraft(null);
      const [first, last] = [points[0], points[points.length - 1]];
      if (points.length < 2 || !first || !last) {
        return;
      }
      const finished = straight ? straightLine(first, last) : points;
      if (drawMode === "fade") {
        context.sketch?.({ points: thinned(finished, MAX_SKETCH_POINTS), color, size });
        return;
      }
      const stroke = {
        id: createId("draw"),
        color,
        size,
        points: finished,
        ...(drawMode === "master" ? { masterOnly: true as const } : {}),
      };
      context.edit((document) => addDrawStroke(document, context.scene.id, stroke));
    },
    cancel: () => context.setDraft(null),
  };
}

function erase(context: GestureContext, start: PointerSample): Gesture {
  const { eraseMode: mode, eraseSize: size } = context.settings;
  let points = [start.world];
  const preview = () => context.setDraft({ kind: "erase", points, size });
  preview();
  return {
    move(sample) {
      const last = points[points.length - 1] ?? start.world;
      if (points.length < MAX_POINTS_PER_STROKE && distance(last, sample.world) >= size / 4) {
        points = [...points, sample.world];
        preview();
      }
    },
    end() {
      context.setDraft(null);
      context.edit((document) => eraseDrawings(document, context.scene.id, points, size, mode));
    },
    cancel: () => context.setDraft(null),
  };
}

export function pingOnTap(gesture: Gesture, at: Point, ping: (point: Point) => void): Gesture {
  return {
    move: gesture.move,
    end(sample, moved) {
      if (moved) {
        gesture.end(sample, moved);
        return;
      }
      gesture.cancel();
      ping(at);
    },
    cancel: gesture.cancel,
  };
}

function placeTemplate(context: GestureContext, start: PointerSample): Gesture {
  const borderHit = context.template && hitTemplateBorder(context, start.world);
  if (borderHit && context.template) {
    context.template.select(borderHit.id);
    return dragTemplate(context, start, borderHit, context.template);
  }
  const { templateShape, templateColor, templateLabel, templateKind, triggerSoundId } =
    context.settings;
  const trigger = templateKind === "trigger";
  const template = (target: Point) => ({
    shape: templateShape,
    label: templateLabel.trim().slice(0, 40),
    color: trigger ? canvasTheme.trigger : templateColor,
    size: context.scene.grid.size,
    points: [start.world, target] as [Point, Point],
    ...(trigger && { trigger: true as const, soundId: triggerSoundId || undefined }),
  });
  return {
    move: (sample) => context.setDraft({ kind: "template", template: template(sample.world) }),
    end(sample, moved) {
      context.setDraft(null);
      if (moved && distance(start.world, sample.world) >= context.scene.grid.size / 4) {
        context.edit((document) => addTemplate(document, context.scene.id, template(sample.world)));
      }
    },
    cancel: () => context.setDraft(null),
  };
}

function placeDoor(context: GestureContext, start: PointerSample): Gesture {
  const anchor = gridCorner(context, start);
  let tip = anchor;
  return {
    move(sample) {
      tip = gridCorner(context, sample);
      context.setDraft({ kind: "door", points: [anchor, tip] });
    },
    end(_sample, moved) {
      context.setDraft(null);
      if (moved && distance(anchor, tip) >= context.scene.grid.size / 2) {
        context.edit((document) => addDoor(document, context.scene.id, [anchor, tip]));
        return;
      }
      const hit = hitDoor(context, start.world);
      if (!hit) {
        return;
      }
      const action = context.settings.doorAction;
      context.edit((document) =>
        action === "open"
          ? toggleDoor(document, context.scene.id, hit.id)
          : toggleDoorFlag(
              document,
              context.scene.id,
              hit.id,
              action === "lock" ? "locked" : "secret",
            ),
      );
    },
    cancel: () => context.setDraft(null),
  };
}

function measure(context: GestureContext, start: PointerSample): Gesture {
  const from = cellCenter(context, start);
  context.setDraft(null);
  return {
    move: (sample) => context.setDraft({ kind: "measure", from, to: cellCenter(context, sample) }),
    end(_sample, moved) {
      if (!moved) {
        context.setDraft(null);
      }
    },
    cancel: () => context.setDraft(null),
  };
}

function selectOnTap(context: GestureContext, start: GestureStart, target: EntityRef): Gesture {
  const drag = select(context, start);
  return {
    ...drag,
    end(sample, moved) {
      drag.end(sample, moved);
      if (!moved) {
        context.select([target]);
      }
    },
  };
}

export function beginGesture(tool: ToolId, context: GestureContext, start: GestureStart): Gesture {
  const [only] = context.selection;
  if (start.handle && only && context.selection.length === 1) {
    return transformEntity(context, only, start.handle);
  }
  if (start.target && PLACING_TOOLS.has(tool)) {
    return selectOnTap(context, start, start.target);
  }
  switch (tool) {
    case "select":
      return select(context, start);
    case "pan":
      return panView(context, start);
    case "token":
      return placeTokenAt(context);
    case "stamp":
      return placeStampAt(context);
    case "text":
      return placeTextAt(context);
    case "shape":
      return drawShape(context, start);
    case "fog":
      return paintFog(context, start);
    case "draw":
      return draw(context, start);
    case "erase":
      return erase(context, start);
    case "template":
      return placeTemplate(context, start);
    case "door":
      return placeDoor(context, start);
    case "measure":
      return measure(context, start);
  }
}
