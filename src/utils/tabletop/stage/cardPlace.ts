import { clamp } from "@/utils/schema";

const GAP = 16;
const MAX_RISE = 160;

interface Size {
  width: number;
  height: number;
}

interface Corner {
  x: number;
  y: number;
}

interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function cardPlace(
  box: Corner & Size,
  card: Size,
  area: Area,
): { left: number; top: number } {
  const after = box.x + box.width + GAP;
  const before = box.x - GAP - card.width;
  const lastLeft = Math.max(area.left, area.right - card.width);
  const lastTop = Math.max(area.top, area.bottom - card.height);
  const left = after <= lastLeft ? after : before >= area.left ? before : lastLeft;
  return {
    left: Math.max(area.left, left),
    top: clamp(box.y + box.height / 2 - Math.min(card.height / 2, MAX_RISE), area.top, lastTop),
  };
}
