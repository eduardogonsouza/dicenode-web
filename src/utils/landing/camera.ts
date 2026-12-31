import { ease, mix, span, type Point } from "./motion";

export const DESK = { w: 1440, h: 900, x: 177.46, y: 180.44, k: 0.536587 };

export interface Camera extends Point {
  k: number;
}
export interface Television extends Point {
  w: number;
}
export interface Views {
  phone: boolean;
  hero: Camera;
  room: Camera;
  desk: Camera;
  pair: Camera;
  tv: Television;
}

const onWorld = (k: number, wx: number, wy: number, sx: number, sy: number): Camera => {
  const deskK = k / DESK.k;
  return {
    k: deskK,
    x: sx - (DESK.x + wx * DESK.k) * deskK,
    y: sy - (DESK.y + wy * DESK.k) * deskK,
  };
};
const centred = (k: number, cx: number, top: number): Camera => ({
  k,
  x: cx - (DESK.w * k) / 2,
  y: top,
});

function phoneViews(w: number, h: number): Views {
  const top = 74;
  const gap = Math.min(26, h * 0.03);
  const final = Math.min((w - 24) / DESK.w, (h - top - gap - 262) / 2 / DESK.h);
  const wide = Math.min((w * 1.75) / DESK.w, (h * 0.5) / DESK.h);
  return {
    phone: true,
    hero: onWorld(
      Math.max(w / 520, h / 1050),
      930,
      400,
      w * 0.5,
      Math.min(h * 0.38, h * 0.75 - 319),
    ),
    room: onWorld(w / 760, 1100, 340, w * 0.5, h * 0.38),
    desk: { k: wide, x: 12 - DESK.w * wide * 0.09, y: 84 },
    pair: centred(final, w / 2, top),
    tv: { w: DESK.w * final, x: (w - DESK.w * final) / 2, y: top + DESK.h * final + gap },
  };
}

function deskViews(w: number, h: number): Views {
  const deskK = Math.min((w * 0.8) / DESK.w, (h * 0.66) / DESK.h);
  const free = Math.min(w - 96, 1560);
  const pairK = Math.min((free * 0.56) / DESK.w, (h * 0.6) / DESK.h);
  const tvW = Math.min(free * 0.4, (h * 0.52 * 16) / 10);
  const left = (w - (DESK.w * pairK + 40 + tvW)) / 2;
  const middle = 88 + (h * 0.62) / 2;
  return {
    phone: false,
    hero: onWorld(Math.max(w / 1576, h / 985), 985, 390, w * 0.66, h * 0.38),
    room: onWorld(Math.min(w / 1300, h / 760), 1040, 370, w * 0.6, h * 0.47),
    desk: centred(deskK, w / 2, 84),
    pair: { k: pairK, x: left, y: middle - (DESK.h * pairK) / 2 },
    tv: { w: tvW, x: left + DESK.w * pairK + 40, y: middle - (tvW * 10) / 16 / 2 },
  };
}

export const viewsFor = (w: number, h: number) => (w < 761 ? phoneViews(w, h) : deskViews(w, h));

function blend(a: Camera, b: Camera, t: number): Camera {
  const k = a.k * (b.k / a.k) ** t;
  const share = Math.abs(b.k - a.k) < 1e-6 ? t : (k - a.k) / (b.k - a.k);
  return { k, x: mix(a.x, b.x, share), y: mix(a.y, b.y, share) };
}

export const pairing = (p: number) => ease(span(p, 0.6, 0.77));

export function cameraAt(p: number, views: Views) {
  if (p < 0.2) return blend(views.hero, views.room, ease(span(p, 0.03, 0.2)));
  if (p < 0.6) return blend(views.room, views.desk, ease(span(p, 0.41, 0.57)));
  return blend(views.desk, views.pair, pairing(p));
}

export const toScreen = (camera: Camera, { x, y }: Point): Point => ({
  x: camera.x + (DESK.x + x * DESK.k) * camera.k,
  y: camera.y + (DESK.y + y * DESK.k) * camera.k,
});

export const toWorld = (camera: Camera, { x, y }: Point): Point => ({
  x: ((x - camera.x) / camera.k - DESK.x) / DESK.k,
  y: ((y - camera.y) / camera.k - DESK.y) / DESK.k,
});
