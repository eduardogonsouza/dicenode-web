import { WORLD_HEIGHT, WORLD_WIDTH } from "@/utils/tabletop/model/limits";
import { clamp } from "@/utils/schema";
import type { Insets, Viewport } from "@/types/editor";
import type { Point } from "@/types/tabletop";
import type { Box } from "./transform";

export const RULER_SIZE = 40;
export const OFF_WORLD_REACH = 6_000;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 6;
const FRAME_MARGIN = 3;
const PORTRAIT_ZOOM = 2;

const FRAME_WIDTH = WORLD_WIDTH + RULER_SIZE;
const FRAME_HEIGHT = WORLD_HEIGHT + RULER_SIZE;

const HOME_VIEWPORT: Viewport = {
  x: FRAME_WIDTH / 2 - RULER_SIZE,
  y: FRAME_HEIGHT / 2 - RULER_SIZE,
  zoom: 1,
};

export function viewRectOf({ x, y, zoom }: Viewport) {
  const width = FRAME_WIDTH / zoom;
  const height = FRAME_HEIGHT / zoom;
  return { x: x - width / 2, y: y - height / 2, width, height };
}

export function viewBoxOf(viewport: Viewport): string {
  const { x, y, width, height } = viewRectOf(viewport);
  return `${x} ${y} ${width} ${height}`;
}

function clampViewport({ x, y, zoom }: Viewport): Viewport {
  return {
    x: clamp(x, 0, WORLD_WIDTH),
    y: clamp(y, 0, WORLD_HEIGHT),
    zoom: clamp(zoom, MIN_ZOOM, MAX_ZOOM),
  };
}

export function zoomAt(viewport: Viewport, focus: Point, factor: number): Viewport {
  const zoom = clamp(viewport.zoom * factor, MIN_ZOOM, MAX_ZOOM);
  const ratio = viewport.zoom / zoom;
  return clampViewport({
    x: focus.x + (viewport.x - focus.x) * ratio,
    y: focus.y + (viewport.y - focus.y) * ratio,
    zoom,
  });
}

export function panBy(viewport: Viewport, delta: Point): Viewport {
  return clampViewport({ ...viewport, x: viewport.x - delta.x, y: viewport.y - delta.y });
}

function placeAt(home: Viewport, point: Point, zoom: number): Viewport {
  const ratio = home.zoom / zoom;
  return clampViewport({
    x: point.x + (home.x - HOME_VIEWPORT.x) * ratio,
    y: point.y + (home.y - HOME_VIEWPORT.y) * ratio,
    zoom,
  });
}

export function centerAt(home: Viewport, current: Viewport, point: Point): Viewport {
  return placeAt(home, point, current.zoom);
}

export function frameBox(home: Viewport, box: Pick<Box, "x" | "y" | "width" | "height">): Viewport {
  const width = Math.max(1, box.width) * FRAME_MARGIN;
  const height = Math.max(1, box.height) * FRAME_MARGIN;
  const zoom = clamp(
    home.zoom * Math.min(WORLD_WIDTH / width, WORLD_HEIGHT / height),
    MIN_ZOOM,
    MAX_ZOOM,
  );
  return placeAt(home, box, zoom);
}

export function fitViewport(width: number, height: number, insets: Insets): Viewport {
  if (width <= 0 || height <= 0) {
    return HOME_VIEWPORT;
  }
  const freeWidth = Math.max(1, width - insets.left - insets.right);
  const freeHeight = Math.max(1, height - insets.top - insets.bottom);
  const base = Math.min(width / FRAME_WIDTH, height / FRAME_HEIGHT);
  const portraitZoom = freeHeight > freeWidth ? PORTRAIT_ZOOM : 1;
  const fit = Math.min((freeWidth / FRAME_WIDTH) * portraitZoom, freeHeight / FRAME_HEIGHT);
  const shiftX = insets.left + freeWidth / 2 - width / 2;
  const shiftY = insets.top + freeHeight / 2 - height / 2;
  return clampViewport({
    x: HOME_VIEWPORT.x - shiftX / fit,
    y: HOME_VIEWPORT.y - shiftY / fit,
    zoom: fit / base,
  });
}
