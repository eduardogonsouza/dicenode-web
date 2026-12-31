import type { TourSide, TourStep } from "@/utils/tabletop/editor/tour";

const PADDING = 6;
const EDGE = 3;
const MARGIN = 12;
const SHORT_SCREEN = 600;
const ARROW_HALF = 7;
const ARROW_INSET = 20;
const HOLE_RADIUS = 18;
const ALL_SIDES: readonly TourSide[] = ["bottom", "top", "right", "left"];

interface Size {
  width: number;
  height: number;
}

export interface TourPlace {
  screen: Size;
  areas: DOMRect[];
  side: TourSide;
  fits: boolean;
  x: number;
  y: number;
  arrow: number;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

function isVisible(element: Element, screen: Size) {
  const { width, height, left, top } = element.getBoundingClientRect();
  return (
    width > 1 &&
    height > 1 &&
    left < screen.width &&
    top < screen.height &&
    element.checkVisibility({ visibilityProperty: true })
  );
}

function rectsOf(target: string, screen: Size) {
  return [...document.querySelectorAll(`[data-tour="${target}"]`)]
    .filter((element) => isVisible(element, screen))
    .map((element) => element.getBoundingClientRect());
}

function union(rects: readonly DOMRect[]) {
  const left = Math.min(...rects.map((rect) => rect.left));
  const top = Math.min(...rects.map((rect) => rect.top));
  const right = Math.max(...rects.map((rect) => rect.right));
  const bottom = Math.max(...rects.map((rect) => rect.bottom));
  return new DOMRect(left, top, right - left, bottom - top);
}

function padded({ left, top, right, bottom }: DOMRect, screen: Size) {
  const x = Math.max(left - PADDING, EDGE);
  const y = Math.max(top - PADDING, EDGE);
  return new DOMRect(
    x,
    y,
    Math.min(right + PADDING, screen.width - EDGE) - x,
    Math.min(bottom + PADDING, screen.height - EDGE) - y,
  );
}

function placeBeside(area: DOMRect, anchor: DOMRect, side: TourSide, balloon: Size, screen: Size) {
  const gap = screen.height <= SHORT_SCREEN ? 8 : 16;
  const centerX = anchor.left + anchor.width / 2;
  const centerY = anchor.top + anchor.height / 2;
  const upright = side === "top" || side === "bottom";
  const wanted = {
    right: { x: area.right + gap, y: centerY - balloon.height / 2 },
    left: { x: area.left - gap - balloon.width, y: centerY - balloon.height / 2 },
    bottom: { x: centerX - balloon.width / 2, y: area.bottom + gap },
    top: { x: centerX - balloon.width / 2, y: area.top - gap - balloon.height },
  }[side];
  const x = clamp(wanted.x, MARGIN, screen.width - MARGIN - balloon.width);
  const y = clamp(wanted.y, MARGIN, screen.height - MARGIN - balloon.height);
  const along = upright ? centerX - x : centerY - y;
  const length = upright ? balloon.width : balloon.height;
  return {
    side,
    fits: upright ? y === wanted.y : x === wanted.x,
    x: Math.round(x),
    y: Math.round(y),
    arrow: clamp(along - ARROW_HALF, ARROW_INSET, length - ARROW_INSET - 2 * ARROW_HALF),
  };
}

export function placeTour(step: TourStep, balloon: Size): TourPlace | null {
  const screen = { width: window.innerWidth, height: window.innerHeight };
  const anchorRect = step.anchor && rectsOf(step.anchor, screen)[0];
  const options = step.targets.flatMap((targets) => {
    const found = targets.map((target) => rectsOf(target, screen));
    if (!found[0]?.length) return [];
    const rects = found.flat();
    const areas = (step.joined ? [union(rects)] : rects).map((rect) => padded(rect, screen));
    const [first] = areas;
    if (!first) return [];
    return [...step.sides, ...ALL_SIDES].map((side) => ({
      screen,
      areas,
      ...placeBeside(union(areas), anchorRect || first, side, balloon, screen),
    }));
  });
  return options.find(({ fits }) => fits) ?? options[0] ?? null;
}

function hole({ x, y, width, height }: DOMRect) {
  const radius = Math.min(HOLE_RADIUS, width / 2, height / 2);
  const across = width - 2 * radius;
  const down = height - 2 * radius;
  const arc = (dx: number, dy: number) => `a${radius} ${radius} 0 0 1 ${dx} ${dy}`;
  return `M${x + radius} ${y}h${across}${arc(radius, radius)}v${down}${arc(-radius, radius)}h${-across}${arc(-radius, -radius)}v${-down}${arc(radius, -radius)}z`;
}

export function spotlights({ areas }: TourPlace): [DOMRect, DOMRect] {
  const [first = new DOMRect(), second] = areas;
  const middle = new DOMRect(first.x + first.width / 2, first.y + first.height / 2, 0, 0);
  return [first, second ?? middle];
}

export function veilPath(place: TourPlace) {
  const { width, height } = place.screen;
  return `path(evenodd, "M0 0h${width}v${height}h${-width}z${spotlights(place).map(hole).join("")}")`;
}
