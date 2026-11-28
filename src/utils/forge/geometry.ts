import type { CropInsets } from "@/types/forge";

export const PORTRAIT = [0.06, 0.08, 0.15, 0.08] as const satisfies CropInsets;

const FOCUS_Y = 0.35;
const MIN_CROP = 8;

export function coverCrop(
  natural: { width: number; height: number },
  box: { w: number; h: number },
  crop: CropInsets = [0, 0, 0, 0],
): { cropX: number; cropY: number; width: number; height: number; scaleX: number; scaleY: number } {
  const [top, right, bottom, left] = crop;
  const usableW = natural.width * (1 - left - right);
  const usableH = natural.height * (1 - top - bottom);
  const scale = Math.max(box.w / usableW, box.h / usableH);
  const width = box.w / scale;
  const height = box.h / scale;
  return {
    cropX: natural.width * left + (usableW - width) / 2,
    cropY: natural.height * top + (usableH - height) * FOCUS_Y,
    width,
    height,
    scaleX: scale,
    scaleY: scale,
  };
}

export function cropArea(
  rect: { left: number; top: number; width: number; height: number; strokeWidth: number },
  doc: { w: number; h: number },
): { left: number; top: number; width: number; height: number } | null {
  const left = Math.max(0, Math.round(rect.left));
  const top = Math.max(0, Math.round(rect.top));
  const right = Math.min(doc.w, Math.round(rect.left + rect.width - rect.strokeWidth));
  const bottom = Math.min(doc.h, Math.round(rect.top + rect.height - rect.strokeWidth));
  if (right - left < MIN_CROP || bottom - top < MIN_CROP) return null;
  return { left, top, width: right - left, height: bottom - top };
}
