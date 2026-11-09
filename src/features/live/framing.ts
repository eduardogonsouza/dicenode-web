import { WORLD_HEIGHT, WORLD_WIDTH } from "@/features/tabletop/model/limits";
import { clamp } from "@/lib/schema";
import type { LiveCamera } from "@/types/live";
import type { Point } from "@/types/tabletop";

const WHOLE_MAP: LiveCamera = { x: 0, y: 0, width: WORLD_WIDTH, height: WORLD_HEIGHT };

export function narrowFraming(
  camera: LiveCamera | null,
  aspect: number,
  focus: Point | null,
): LiveCamera {
  const base = camera ?? WHOLE_MAP;
  if (aspect <= 0 || base.width / base.height <= aspect) {
    return base;
  }
  const width = base.height * aspect;
  const center = focus
    ? clamp(focus.x, base.x + width / 2, base.x + base.width - width / 2)
    : base.x + base.width / 2;
  return { x: center - width / 2, y: base.y, width, height: base.height };
}
