import { moveEntities, placeStamp, type EntityMove } from "@/utils/tabletop/model/entities";
import { MAX_POINTS_PER_STROKE } from "@/utils/tabletop/model/limits";
import { snapToGrid, snapTokenCenter } from "@/utils/tabletop/model/geometry";
import {
  addDoor,
  addDrawStroke,
  addFogStroke,
  addTemplate,
  placeToken,
  removeTemplate,
  toggleDoor,
} from "@/utils/tabletop/model/operations";
import { createPatchObjectCommand, createPatchTokenCommand } from "@/utils/tabletop/model/commands";
import { stampLabel } from "@/utils/tabletop/stamps/catalog";
import { createId } from "@/utils/id";
import type { Draft, ToolId, ToolSettings, Viewport } from "@/types/editor";
import type {
  EntityRef,
  FogStroke,
  ObjectEntity,
  Point,
  ReversibleDocumentCommand,
  TabletopDocument,
  TabletopScene,
  TokenEntity,
} from "@/types/tabletop";
import { canvasTheme } from "./canvasTheme";
import { boundsOf, distance, distanceToSegment, pointInTemplate } from "./shapes";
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
const DRAW_STEP = 2;

export interface PointerSample {
  world: Point;
  screen: Point;
  altKey: boolean;
}

interface GestureStart extends PointerSample {
  target: EntityRef | null;
  handle: Handle | null;
  shiftKey: boolean;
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
}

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

export function sameRef(left: EntityRef, right: EntityRef) {
  return left.kind === right.kind && left.id === right.id;
}

function snapping(context: GestureContext, sample: PointerSample) {
  return context.scene.grid.visible && !sample.altKey;
}

function cellCenter(context: GestureContext, sample: PointerSample): Point {
  const cell = context.scene.grid.size;
  return snapping(context, sample) ? snapTokenCenter(sample.world, cell, cell) : sample.world;
}

function gridCorner(context: GestureContext, sample: PointerSample): Point {
  return snapping(context, sample)
    ? snapToGrid(sample.world, context.scene.grid.size)
    : sample.world;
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
  const moving = (inSelection ? context.selection : [anchor]).flatMap((ref) => {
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
      const lead = moving.find(({ ref }) => sameRef(ref, anchor)) ?? moving[0];
      if (!moved || !lead) {
        return;
      }
      const target = { x: lead.entity.x + delta.x, y: lead.entity.y + delta.y };
      const snapped =
        "size" in lead.entity && snapping(context, sample)
          ? snapTokenCenter(target, lead.entity.size, context.scene.grid.size)
          : target;
      const shift = { x: snapped.x - lead.entity.x, y: snapped.y - lead.entity.y };
      const moves: EntityMove[] = moving.map(({ ref, entity }) => ({
        ...ref,
        x: entity.x + shift.x,
        y: entity.y + shift.y,
      }));
      context.edit((document) => moveEntities(document, context.scene.id, moves));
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
      const caught: EntityRef[] = [
        ...context.scene.tokens.map((entity) => ({ kind: "token" as const, entity })),
        ...context.scene.objects.map((entity) => ({ kind: "object" as const, entity })),
      ]
        .filter(({ entity }) => insideBox(box, entity))
        .map(({ kind, entity }) => ({ kind, id: entity.id }));
      const kept = start.shiftKey
        ? context.selection.filter((ref) => !caught.some((other) => sameRef(ref, other)))
        : [];
      context.select([...kept, ...caught]);
    },
    cancel: () => context.setDraft(null),
  };
}

function select(context: GestureContext, start: GestureStart): Gesture {
  const entity = start.target && findEntity(context.scene, start.target);
  if (start.target && entity) {
    return entity.locked ? IDLE : dragEntities(context, start, start.target);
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

function draw(context: GestureContext, start: PointerSample): Gesture {
  const { drawColor: color, drawSize: size } = context.settings;
  let points = [start.world];
  const preview = () => context.setDraft({ kind: "draw", points, color, size });
  preview();
  return {
    move(sample) {
      const last = points[points.length - 1] ?? start.world;
      if (points.length < MAX_POINTS_PER_STROKE && distance(last, sample.world) >= DRAW_STEP) {
        points = [...points, sample.world];
        preview();
      }
    },
    end() {
      context.setDraft(null);
      if (points.length < 2) {
        return;
      }
      context.edit((document) =>
        addDrawStroke(document, context.scene.id, { id: createId("draw"), color, size, points }),
      );
    },
    cancel: () => context.setDraft(null),
  };
}

function placeTemplate(context: GestureContext, start: PointerSample): Gesture {
  const template = (target: Point) => ({
    shape: context.settings.templateShape,
    color: canvasTheme.template,
    size: context.scene.grid.size,
    points: [start.world, target] as [Point, Point],
  });
  return {
    move: (sample) => context.setDraft({ kind: "template", template: template(sample.world) }),
    end(sample, moved) {
      context.setDraft(null);
      if (moved) {
        context.edit((document) => addTemplate(document, context.scene.id, template(sample.world)));
        return;
      }
      const hit = context.scene.templates.findLast((candidate) =>
        pointInTemplate(candidate, start.world),
      );
      if (hit) {
        context.edit((document) => removeTemplate(document, context.scene.id, hit.id));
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
      const reach = DOOR_HIT_PIXELS / context.pixelsPerUnit;
      const hit = context.scene.doors.findLast(
        (door) => distanceToSegment(start.world, door.points[0], door.points[1]) <= reach,
      );
      if (hit) {
        context.edit((document) => toggleDoor(document, context.scene.id, hit.id));
      }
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
  if (start.target && (tool === "token" || tool === "stamp")) {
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
    case "fog":
      return paintFog(context, start);
    case "draw":
      return draw(context, start);
    case "template":
      return placeTemplate(context, start);
    case "door":
      return placeDoor(context, start);
    case "measure":
      return measure(context, start);
  }
}
