import { MAX_POINTS_PER_STROKE } from "@/features/tabletop/model/limits";
import { snapToGrid, snapTokenCenter } from "@/features/tabletop/model/geometry";
import {
  addDoor,
  addDrawStroke,
  addFogStroke,
  addTemplate,
  moveToken,
  placeToken,
  removeTemplate,
  toggleDoor,
} from "@/features/tabletop/model/operations";
import { createId } from "@/lib/id";
import type { Draft, ToolId, ToolSettings, Viewport } from "@/types/editor";
import type {
  FogStroke,
  Point,
  ReversibleDocumentCommand,
  TabletopDocument,
  TabletopScene,
  TokenEntity,
} from "@/types/tabletop";
import { canvasTheme } from "./canvasTheme";
import { distance, distanceToSegment, pointInTemplate } from "./shapes";
import { panBy } from "./viewport";

const DOOR_HIT_PIXELS = 16;
const DRAW_STEP = 2;

export interface PointerSample {
  world: Point;
  screen: Point;
  altKey: boolean;
}

export interface GestureStart extends PointerSample {
  tokenId: string | null;
}

export interface GestureContext {
  scene: TabletopScene;
  settings: ToolSettings;
  viewport: Viewport;
  pixelsPerUnit: number;
  edit: (build: (document: TabletopDocument) => ReversibleDocumentCommand | null) => void;
  select: (tokenId: string | null) => void;
  setDraft: (draft: Draft | null) => void;
  setViewport: (viewport: Viewport) => void;
  previewToken: (token: TokenEntity, point: Point | null) => void;
}

export interface Gesture {
  move: (sample: PointerSample) => void;
  end: (sample: PointerSample, moved: boolean) => void;
  cancel: () => void;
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

function dragToken(context: GestureContext, start: PointerSample, token: TokenEntity): Gesture {
  const offset = { x: token.x - start.world.x, y: token.y - start.world.y };
  let target: Point = token;
  return {
    move(sample) {
      target = { x: sample.world.x + offset.x, y: sample.world.y + offset.y };
      context.previewToken(token, target);
    },
    end(sample, moved) {
      context.previewToken(token, null);
      if (!moved) {
        return;
      }
      const point = snapping(context, sample)
        ? snapTokenCenter(target, token.size, context.scene.grid.size)
        : target;
      context.edit((document) => moveToken(document, context.scene.id, token.id, point));
    },
    cancel: () => context.previewToken(token, null),
  };
}

function select(context: GestureContext, start: GestureStart): Gesture {
  const token = context.scene.tokens.find((candidate) => candidate.id === start.tokenId);
  if (token && !token.locked) {
    return dragToken(context, start, token);
  }
  const pan = panView(context, start);
  return {
    ...pan,
    end(sample, moved) {
      pan.end(sample, moved);
      if (!moved && !token) {
        context.select(null);
      }
    },
  };
}

function placeTokenAt(context: GestureContext, start: GestureStart): Gesture {
  return {
    move: () => undefined,
    end(sample) {
      if (start.tokenId) {
        context.select(start.tokenId);
        return;
      }
      const point = cellCenter(context, sample);
      const tokenId = createId("token");
      context.edit((document) =>
        placeToken(document, context.scene.id, point, canvasTheme.chalk, tokenId),
      );
      context.select(tokenId);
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

export function beginGesture(tool: ToolId, context: GestureContext, start: GestureStart): Gesture {
  switch (tool) {
    case "select":
      return select(context, start);
    case "pan":
      return panView(context, start);
    case "token":
      return placeTokenAt(context, start);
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
