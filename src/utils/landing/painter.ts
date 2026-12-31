import { cameraAt, DESK, pairing, type Views, viewsFor } from "./camera";
import { ease, mix, settle, span, type Point } from "./motion";

const WORLD = { w: 1600, h: 1000 };
const FOG_SCALE = 0.5;
const SCREEN_RADIUS = 12;
const SHADE = { w: 640, h: 400, margin: 80 };

interface Room extends Point {
  w: number;
  h: number;
  door: Point;
}
const CORRIDOR: Room = { x: 750, y: 400, w: 700, h: 150, door: { x: 880, y: 475 } };
const LIBRARY: Room = { x: 750, y: 100, w: 700, h: 300, door: { x: 880, y: 400 } };
const BASEMENT: Room = { x: 1050, y: 550, w: 400, h: 350, door: { x: 1230, y: 550 } };
const FIRST_SPOTS = [
  { x: 912, y: 475, r: 285 },
  { x: 1037, y: 300, r: 262 },
  { x: 750, y: 412, r: 190 },
];
const WALK = [
  { at: 0.13, x: 875, y: 475 },
  { at: 0.21, x: 885, y: 440 },
  { at: 0.27, x: 885, y: 330 },
  { at: 0.34, x: 1190, y: 345 },
  { at: 0.41, x: 1190, y: 345 },
  { at: 0.46, x: 1125, y: 475 },
  { at: 0.84, x: 1125, y: 475 },
  { at: 0.88, x: 1225, y: 490 },
  { at: 0.93, x: 1225, y: 625 },
] as const;

interface Token extends Point {
  r: number;
  color: string;
  letter: string;
  name: string;
  hp: number;
  turn?: number;
  alpha?: number;
  lift?: number;
}

const LUIZA: Token = {
  x: 1310,
  y: 470,
  r: 25,
  color: "#f28bc0",
  letter: "L",
  name: "Luíza",
  hp: 1,
};
const CAIO: Token = {
  x: 975,
  y: 300,
  r: 25,
  color: "#74b9ff",
  letter: "C",
  name: "Caio",
  hp: 0.55,
};
const GUILHERMINA = { r: 25, color: "#a184ff", letter: "G", name: "Guilhermina", hp: 0.8 };
const ZOMBIE: Token = {
  x: 1300,
  y: 740,
  r: 37.5,
  color: "#e06a52",
  letter: "Z",
  name: "Zumbi de Sangue",
  hp: 0.78,
};

export interface Frame {
  w: number;
  h: number;
  ratio: number;
}

export interface Lantern {
  spot: Point;
  trail: Point[];
}

interface Scenery {
  map: ImageBitmap;
  desk: ImageBitmap;
  lantern: Lantern;
  isCalm: () => boolean;
}

function walkAt(p: number, lantern: Point): Point {
  const next = WALK.findIndex(({ at }) => at > p);
  if (next === 0) return lantern;
  const to = WALK[next];
  if (!to) return WALK[WALK.length - 1]!;
  const from = next === 1 ? { ...lantern, at: WALK[0].at } : WALK[next - 1]!;
  const t = ease(span(p, from.at, to.at));
  return { x: mix(from.x, to.x, t), y: mix(from.y, to.y, t) };
}

function screenShade() {
  const sheet = document.createElement("canvas");
  sheet.width = SHADE.w + SHADE.margin * 2;
  sheet.height = SHADE.h + SHADE.margin * 2;
  const brush = sheet.getContext("2d")!;
  brush.shadowColor = "#000000d9";
  brush.shadowBlur = 40;
  brush.shadowOffsetY = 16;
  brush.beginPath();
  brush.roundRect(SHADE.margin, SHADE.margin, SHADE.w, SHADE.h, 8);
  brush.fill();
  return sheet;
}

export function createPainter(
  canvas: HTMLCanvasElement,
  { map, desk: deskShot, lantern, isCalm }: Scenery,
) {
  const pen = canvas.getContext("2d")!;
  const fog = document.createElement("canvas");
  const ink = fog.getContext("2d")!;
  fog.width = WORLD.w * FOG_SCALE;
  fog.height = WORLD.h * FOG_SCALE;
  const shade = screenShade();

  const box = (x: number, y: number, w: number, h: number, r: number) => {
    pen.beginPath();
    pen.roundRect(x, y, w, h, r);
  };

  const hole = (x: number, y: number, r: number, strength = 1) => {
    const light = ink.createRadialGradient(x, y, r * 0.6, x, y, r);
    light.addColorStop(0, `rgba(0,0,0,${strength})`);
    light.addColorStop(1, "rgba(0,0,0,0)");
    ink.fillStyle = light;
    ink.beginPath();
    ink.arc(x, y, r, 0, Math.PI * 2);
    ink.fill();
  };

  const open = ({ x, y, w, h, door }: Room, amount: number) => {
    if (amount <= 0) return;
    const reach = Math.max(
      ...[x, x + w].flatMap((a) => [y, y + h].map((b) => Math.hypot(a - door.x, b - door.y))),
    );
    ink.save();
    ink.beginPath();
    ink.rect(x - 4, y - 4, w + 8, h + 8);
    ink.clip();
    hole(door.x, door.y, Math.max(1, (reach / 0.6) * amount));
    ink.restore();
  };

  const paintFog = (p: number, color: string) => {
    ink.setTransform(FOG_SCALE, 0, 0, FOG_SCALE, 0, 0);
    ink.globalCompositeOperation = "copy";
    ink.fillStyle = color;
    ink.fillRect(0, 0, WORLD.w, WORLD.h);
    ink.globalCompositeOperation = "destination-out";
    const glow = 1 - span(p, 0.2, 0.36);
    if (glow > 0) {
      FIRST_SPOTS.forEach(({ x, y, r }) => hole(x, y, r, glow));
      lantern.trail.forEach(({ x, y }) => hole(x, y, 180, glow));
    }
    open(CORRIDOR, settle(span(p, 0.14, 0.24)));
    open(LIBRARY, settle(span(p, 0.25, 0.38)));
    open(BASEMENT, settle(span(p, 0.885, 0.97)));
  };

  const token = ({ x, y, r, color, letter, name, hp, turn = 0, alpha = 1, lift = 0 }: Token) => {
    if (alpha <= 0) return;
    pen.save();
    pen.translate(x, y - lift * 60);
    pen.scale(1 + lift * 0.35, 1 + lift * 0.35);
    pen.globalAlpha *= alpha;
    if (turn > 0) {
      pen.save();
      pen.globalAlpha *= turn;
      pen.strokeStyle = "#e9e3cf";
      pen.lineWidth = 3.5;
      pen.setLineDash([11, 7]);
      pen.beginPath();
      pen.arc(0, 0, r * 1.82, 0, Math.PI * 2);
      pen.stroke();
      pen.restore();
    }
    pen.beginPath();
    pen.arc(0, 0, r, 0, Math.PI * 2);
    pen.fillStyle = "#1c262be0";
    pen.fill();
    pen.strokeStyle = color;
    pen.lineWidth = 4;
    pen.stroke();
    pen.fillStyle = color;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.font = `700 ${r * 1.05}px "Courier Prime"`;
    pen.fillText(letter, 0, r * 0.06);
    const bar = r * 1.6;
    pen.fillStyle = "#00000099";
    pen.fillRect(-bar / 2, r + 10, bar, 7);
    pen.fillStyle = color;
    pen.fillRect(-bar / 2, r + 10, bar * hp, 7);
    pen.font = '700 20px "Courier Prime"';
    pen.lineJoin = "round";
    pen.lineWidth = 6;
    pen.strokeStyle = "#0d1214";
    pen.strokeText(name, 0, r + 38);
    pen.fillStyle = "#cfcab8";
    pen.fillText(name, 0, r + 38);
    pen.restore();
  };

  const agents = (p: number, turn: number) => {
    const drop = (from: number) => (isCalm() ? Number(p >= from) : span(p, from, from + 0.055));
    const luiza = drop(0.18);
    const caio = drop(0.285);
    token({ ...LUIZA, alpha: luiza, lift: 1 - settle(luiza) });
    token({
      ...CAIO,
      alpha: Math.max(1 - span(p, 0.1, 0.12), caio),
      lift: p > 0.12 ? 1 - settle(caio) : 0,
    });
    token({ ...GUILHERMINA, ...walkAt(p, lantern.spot), turn });
  };

  const world = (p: number, forPlayers: boolean) => {
    pen.save();
    pen.beginPath();
    pen.rect(0, 0, WORLD.w, WORLD.h);
    pen.clip();
    pen.fillStyle = "#0b1012";
    pen.fillRect(0, 0, WORLD.w, WORLD.h);
    pen.drawImage(map, 0, 0, WORLD.w, WORLD.h);
    const master = forPlayers ? 0 : span(p, 0.44, 0.56);
    const found = settle(span(p, 0.89, 0.97));
    token({ ...ZOMBIE, alpha: forPlayers ? found : 1 });
    const tint = (to: number) => Math.round(mix(8, to, master));
    paintFog(p, forPlayers ? "#04080a" : `rgb(${tint(13)} ${tint(23)} ${tint(26)})`);
    pen.save();
    pen.globalAlpha = mix(1, 0.8, master);
    pen.drawImage(fog, 0, 0, WORLD.w, WORLD.h);
    pen.restore();
    agents(p, master);
    pen.restore();
  };

  const shadow = (x: number, y: number, w: number, h: number) => {
    const across = (SHADE.margin * w) / SHADE.w;
    const down = (SHADE.margin * h) / SHADE.h;
    pen.drawImage(shade, x - across, y - down, w + across * 2, h + down * 2);
  };

  const stand = (width: number, top: number) => {
    pen.fillStyle = "#1b1b1b";
    pen.beginPath();
    pen.moveTo(width * 0.42, top);
    pen.lineTo(width * 0.58, top);
    pen.lineTo(width * 0.6, top + 24);
    pen.lineTo(width * 0.4, top + 24);
    pen.fill();
    box(width * 0.3, top + 24, width * 0.4, 5, 2.5);
    pen.fill();
  };

  const onAir = (label: number) => {
    const text = "No ar";
    pen.font = `700 ${label}px "Libre Franklin"`;
    pen.fillStyle = "#c0312a";
    box(10, 10, pen.measureText(text).width + label * 2.6, label * 1.9, label);
    pen.fill();
    pen.fillStyle = "#fff";
    pen.beginPath();
    pen.arc(10 + label * 0.95, 10 + label * 0.95, label * 0.24, 0, Math.PI * 2);
    pen.fill();
    pen.textAlign = "left";
    pen.textBaseline = "middle";
    pen.fillText(text, 10 + label * 1.55, 10 + label);
  };

  const television = (p: number, screenWidth: number, { tv, phone }: Views, away: number) => {
    const height = (tv.w * 10) / 16;
    const bezel = phone ? 5 : 9;
    pen.save();
    pen.translate(tv.x + away * (screenWidth - tv.x + bezel), tv.y);
    if (!phone) stand(tv.w, height + bezel);
    shadow(-bezel, -bezel, tv.w + bezel * 2, height + bezel * 2);
    pen.fillStyle = "#1b1b1b";
    box(-bezel, -bezel, tv.w + bezel * 2, height + bezel * 2, 10);
    pen.fill();
    pen.strokeStyle = "#474747";
    pen.stroke();
    pen.save();
    box(0, 0, tv.w, height, 4);
    pen.clip();
    pen.scale(tv.w / WORLD.w, tv.w / WORLD.w);
    world(p, true);
    pen.restore();
    onAir(phone ? 11 : 13);
    pen.restore();
  };

  return function paint(p: number, { w, h, ratio }: Frame) {
    const views = viewsFor(w, h);
    const camera = cameraAt(p, views);
    const screen = span(p, 0.43, 0.54);
    const desk = { x: camera.x, y: camera.y, w: DESK.w * camera.k, h: DESK.h * camera.k };
    const frame = () => box(desk.x - 8, desk.y - 8, desk.w + 16, desk.h + 16, SCREEN_RADIUS + 6);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.globalAlpha = 1;
    pen.fillStyle = "#080808";
    pen.fillRect(0, 0, w, h);
    pen.save();
    if (screen > 0) {
      pen.save();
      pen.globalAlpha = screen;
      shadow(desk.x - 8, desk.y - 8, desk.w + 16, desk.h + 16);
      pen.fillStyle = "#121212";
      frame();
      pen.fill();
      pen.restore();
      pen.save();
      pen.globalAlpha = screen;
      box(desk.x, desk.y, desk.w, desk.h, SCREEN_RADIUS);
      pen.clip();
      pen.imageSmoothingQuality = "high";
      pen.drawImage(deskShot, desk.x, desk.y, desk.w, desk.h);
      pen.restore();
    }
    pen.translate(camera.x, camera.y);
    pen.scale(camera.k, camera.k);
    pen.translate(DESK.x, DESK.y);
    pen.scale(DESK.k, DESK.k);
    world(p, false);
    pen.restore();
    if (screen > 0) {
      pen.save();
      pen.globalAlpha = screen;
      pen.strokeStyle = "#474747";
      pen.lineWidth = 1;
      frame();
      pen.stroke();
      pen.restore();
    }
    const away = 1 - (views.phone ? ease(span(p, 0.67, 0.79)) : pairing(p));
    if (away < 1) television(p, w, views, away);
    return camera;
  };
}
