import { MAX_TOKEN_SIZE, WORLD_HEIGHT, WORLD_WIDTH } from "@/utils/tabletop/model/limits";
import { tokenHeight } from "@/utils/tabletop/model/geometry";
import type { ObjectEntity, Point, TokenEntity } from "@/types/tabletop";

type Corner = "nw" | "ne" | "se" | "sw";
export type Handle = Corner | "rotate";

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

export interface EntityPreview extends Point {
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
}

export const CORNERS: readonly Corner[] = ["nw", "ne", "se", "sw"];
const MIN_SIZE = 12;
const ROTATION_STEP = 15;

const SIGNS: Record<Corner, Point> = {
  nw: { x: -1, y: -1 },
  ne: { x: 1, y: -1 },
  se: { x: 1, y: 1 },
  sw: { x: -1, y: 1 },
};

type Entity = TokenEntity | ObjectEntity;

const isToken = (entity: Entity): entity is TokenEntity => "size" in entity;

export function entityBox(entity: Entity): Box {
  const width = isToken(entity) ? entity.size : entity.width;
  const height = isToken(entity) ? tokenHeight(entity) : entity.height;
  return { x: entity.x, y: entity.y, width, height, rotation: entity.rotation };
}

export function boundsOf(boxes: Box[]): Box {
  const left = Math.min(...boxes.map((box) => box.x - box.width / 2));
  const right = Math.max(...boxes.map((box) => box.x + box.width / 2));
  const top = Math.min(...boxes.map((box) => box.y - box.height / 2));
  const bottom = Math.max(...boxes.map((box) => box.y + box.height / 2));
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    width: right - left,
    height: bottom - top,
    rotation: 0,
  };
}

export function keepsRatio(entity: Entity) {
  return isToken(entity) ? entity.freeAspect !== true : entity.lockAspectRatio;
}

function turn({ x, y }: Point, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

function snap(value: number, step: number | null) {
  return step ? Math.max(step, Math.round(value / step) * step) : value;
}

export function resizeBox(
  box: Box,
  corner: Corner,
  pointer: Point,
  keepRatio: boolean,
  step: number | null,
): Box {
  const sign = SIGNS[corner];
  const local = turn({ x: pointer.x - box.x, y: pointer.y - box.y }, -box.rotation);
  const anchor = { x: (-sign.x * box.width) / 2, y: (-sign.y * box.height) / 2 };
  let width = Math.max(MIN_SIZE, (local.x - anchor.x) * sign.x);
  let height = Math.max(MIN_SIZE, (local.y - anchor.y) * sign.y);
  if (keepRatio) {
    const scale = Math.max(width / box.width, height / box.height);
    width = box.width * scale;
    height = box.height * scale;
  }
  width = snap(width, step);
  height = keepRatio && step ? (box.height / box.width) * width : snap(height, step);
  const center = turn(
    { x: anchor.x + (sign.x * width) / 2, y: anchor.y + (sign.y * height) / 2 },
    box.rotation,
  );
  return { ...box, x: box.x + center.x, y: box.y + center.y, width, height };
}

export function rotateBox(box: Box, pointer: Point, snapped: boolean): Box {
  const degrees = (Math.atan2(pointer.y - box.y, pointer.x - box.x) * 180) / Math.PI + 90;
  const rotation = snapped ? Math.round(degrees / ROTATION_STEP) * ROTATION_STEP : degrees;
  return { ...box, rotation: ((Math.round(rotation) % 360) + 360) % 360 };
}

export function previewOf(from: Box, to: Box): EntityPreview {
  return {
    x: to.x,
    y: to.y,
    rotation: to.rotation,
    scaleX: to.width / from.width,
    scaleY: to.height / from.height,
  };
}

interface EntityPatch extends Point {
  rotation: number;
  size?: number;
  width?: number;
  height?: number;
}

export function patchOf(entity: Entity, box: Box): EntityPatch {
  const moved = { x: box.x, y: box.y, rotation: box.rotation };
  return isToken(entity)
    ? {
        ...moved,
        size: Math.min(box.width, MAX_TOKEN_SIZE),
        height: box.height === box.width ? undefined : Math.min(box.height, MAX_TOKEN_SIZE),
      }
    : {
        ...moved,
        width: Math.min(box.width, WORLD_WIDTH),
        height: Math.min(box.height, WORLD_HEIGHT),
      };
}
