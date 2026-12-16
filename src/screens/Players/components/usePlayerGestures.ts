import { useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import type { LiveCamera } from "@/types/live";
import type { Point, TokenEntity } from "@/types/tabletop";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/utils/tabletop/model/limits";
import { tokenHeight } from "@/utils/tabletop/model/geometry";
import { clamp } from "@/utils/schema";

const TAP_SLOP = 8;
const TOUCH_RADIUS = 26;
const MIN_CAMERA_WIDTH = 160;
const MAX_CAMERA_WIDTH = WORLD_WIDTH * 1.4;

type Gesture =
  | {
      kind: "press";
      pointerId: number;
      tokenId: string | null;
      grabbable: boolean;
      start: Point;
    }
  | { kind: "drag"; pointerId: number; tokenId: string; last: Point }
  | { kind: "draw"; pointerId: number; points: Point[] }
  | { kind: "pan"; pointerId: number; inverse: DOMMatrix; start: Point; camera: LiveCamera }
  | {
      kind: "pinch";
      inverse: DOMMatrix;
      camera: LiveCamera;
      distance: number;
      middle: Point;
    };

interface GestureOptions {
  svgRef: RefObject<SVGSVGElement | null>;
  tokens: readonly TokenEntity[];
  camera: LiveCamera;
  canGrab: (token: TokenEntity) => boolean;
  onSelect: (tokenId: string | null) => void;
  onDrag: (tokenId: string, at: Point, final: boolean) => void;
  onCamera: (camera: LiveCamera) => void;
  onPoint: (at: Point | null) => void;
  pen?: Pen;
}

interface Pen {
  onPreview: (points: Point[] | null) => void;
  onStroke: (points: Point[]) => void;
}

const PEN_STEP = 3;
const MAX_PEN_POINTS = 2_000;

function toWorld(matrix: DOMMatrix, screen: Point): Point {
  const point = new DOMPoint(screen.x, screen.y).matrixTransform(matrix);
  return { x: point.x, y: point.y };
}

function screenOf(event: ReactPointerEvent): Point {
  return { x: event.clientX, y: event.clientY };
}

function middleOf(points: Point[]): Point {
  const [a, b] = points;
  return a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : (a ?? { x: 0, y: 0 });
}

function distanceOf(points: Point[]): number {
  const [a, b] = points;
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}

export function keepOnMap(camera: LiveCamera): LiveCamera {
  return {
    ...camera,
    x: clamp(camera.x, -camera.width / 2, WORLD_WIDTH - camera.width / 2),
    y: clamp(camera.y, -camera.height / 2, WORLD_HEIGHT - camera.height / 2),
  };
}

export function usePlayerGestures({
  svgRef,
  tokens,
  camera,
  canGrab,
  onSelect,
  onDrag,
  onCamera,
  onPoint,
  pen,
}: GestureOptions) {
  const gesture = useRef<Gesture | null>(null);
  const pointers = useRef(new Map<number, Point>());

  const inverseMatrix = () => svgRef.current?.getScreenCTM()?.inverse() ?? null;

  const hitToken = (screen: Point): TokenEntity | null => {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!matrix) return null;
    const at = toWorld(matrix.inverse(), screen);
    const minimum = TOUCH_RADIUS / (matrix.a || 1);
    let best: { token: TokenEntity; distance: number } | null = null;
    for (const token of tokens) {
      const distance = Math.hypot(token.x - at.x, token.y - at.y);
      const radians = (token.rotation * Math.PI) / 180;
      const dx = at.x - token.x,
        dy = at.y - token.y;
      const x = Math.abs(dx * Math.cos(radians) + dy * Math.sin(radians)) / (token.size / 2);
      const y =
        Math.abs(dy * Math.cos(radians) - dx * Math.sin(radians)) / (tokenHeight(token) / 2);
      const inside = token.frame === "circle" ? x * x + y * y <= 1 : Math.max(x, y) <= 1;
      if ((inside || distance <= minimum) && (!best || distance <= best.distance)) {
        best = { token, distance };
      }
    }
    return best?.token ?? null;
  };

  const startPinch = () => {
    const inverse = inverseMatrix();
    const points = [...pointers.current.values()];
    if (!inverse || points.length < 2) return;
    const current = gesture.current;
    const dragFinger = current?.kind === "drag" && pointers.current.get(current.pointerId);
    if (current?.kind === "drag" && dragFinger) {
      onDrag(current.tokenId, toWorld(inverse, dragFinger), true);
    }
    if (current?.kind === "draw") {
      pen?.onPreview(null);
    }
    gesture.current = {
      kind: "pinch",
      inverse,
      camera,
      distance: Math.max(1, distanceOf(points)),
      middle: toWorld(inverse, middleOf(points)),
    };
  };

  const startPan = (pointerId: number, start: Point) => {
    const inverse = inverseMatrix();
    gesture.current = inverse ? { kind: "pan", pointerId, inverse, start, camera } : null;
  };

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const screen = screenOf(event);
    pointers.current.set(event.pointerId, screen);
    event.currentTarget.setPointerCapture(event.pointerId);
    if (pointers.current.size >= 2) {
      startPinch();
      return;
    }
    const inverse = inverseMatrix();
    if (pen && inverse) {
      event.preventDefault();
      gesture.current = {
        kind: "draw",
        pointerId: event.pointerId,
        points: [toWorld(inverse, screen)],
      };
      return;
    }
    const token = hitToken(screen);
    gesture.current = {
      kind: "press",
      pointerId: event.pointerId,
      tokenId: token?.id ?? null,
      grabbable: token ? canGrab(token) : false,
      start: screen,
    };
    if (token && canGrab(token)) {
      event.preventDefault();
    }
  };

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const screen = screenOf(event);
    if (pointers.current.has(event.pointerId)) {
      pointers.current.set(event.pointerId, screen);
    }
    const current = gesture.current;
    const inverse = inverseMatrix();
    if (!current) {
      if (inverse && event.pointerType === "mouse") onPoint(toWorld(inverse, screen));
      return;
    }

    if (current.kind === "pinch") {
      const points = [...pointers.current.values()];
      if (points.length < 2) return;
      const ratio = distanceOf(points) / current.distance;
      const width = clamp(current.camera.width / ratio, MIN_CAMERA_WIDTH, MAX_CAMERA_WIDTH);
      const height = width * (current.camera.height / current.camera.width);
      const under = toWorld(current.inverse, middleOf(points));
      const u = (under.x - current.camera.x) / current.camera.width;
      const v = (under.y - current.camera.y) / current.camera.height;
      onCamera(
        keepOnMap({
          x: current.middle.x - u * width,
          y: current.middle.y - v * height,
          width,
          height,
        }),
      );
      return;
    }
    if (current.pointerId !== event.pointerId) return;

    if (current.kind === "draw") {
      const at = inverse && toWorld(inverse, screen);
      const last = current.points[current.points.length - 1];
      if (at && last && current.points.length < MAX_PEN_POINTS) {
        if (Math.hypot(at.x - last.x, at.y - last.y) >= PEN_STEP) {
          current.points = [...current.points, at];
          pen?.onPreview(current.points);
        }
      }
      return;
    }

    if (current.kind === "press") {
      if (Math.hypot(screen.x - current.start.x, screen.y - current.start.y) < TAP_SLOP) return;
      if (current.grabbable && current.tokenId && inverse) {
        gesture.current = {
          kind: "drag",
          pointerId: current.pointerId,
          tokenId: current.tokenId,
          last: toWorld(inverse, screen),
        };
      } else {
        startPan(current.pointerId, current.start);
      }
    }

    const active = gesture.current;
    if (active?.kind === "drag" && inverse) {
      active.last = toWorld(inverse, screen);
      onDrag(active.tokenId, active.last, false);
    } else if (active?.kind === "pan") {
      const from = toWorld(active.inverse, active.start);
      const to = toWorld(active.inverse, screen);
      onCamera(
        keepOnMap({
          ...active.camera,
          x: active.camera.x - (to.x - from.x),
          y: active.camera.y - (to.y - from.y),
        }),
      );
    }
  };

  const finish = (event: ReactPointerEvent<SVGSVGElement>, cancelled: boolean) => {
    pointers.current.delete(event.pointerId);
    const current = gesture.current;
    if (!current) return;
    if (current.kind === "pinch") {
      if (pointers.current.size < 2) gesture.current = null;
      return;
    }
    if (current.pointerId !== event.pointerId) return;
    gesture.current = null;
    if (current.kind === "draw") {
      pen?.onPreview(null);
      if (!cancelled && current.points.length >= 2) {
        pen?.onStroke(current.points);
      }
    } else if (current.kind === "press" && !cancelled) {
      onSelect(current.tokenId);
    } else if (current.kind === "drag") {
      const inverse = inverseMatrix();
      onDrag(
        current.tokenId,
        cancelled || !inverse ? current.last : toWorld(inverse, screenOf(event)),
        true,
      );
    }
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: (event: ReactPointerEvent<SVGSVGElement>) => finish(event, false),
    onPointerCancel: (event: ReactPointerEvent<SVGSVGElement>) => finish(event, true),
    onPointerLeave: () => onPoint(null),
  };
}
