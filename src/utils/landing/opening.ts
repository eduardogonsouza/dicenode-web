import { DESK, toScreen, toWorld, type Camera } from "./camera";
import { clamp, settle, span, type Point } from "./motion";
import { createPainter, type Frame, type Lantern } from "./painter";

const RISE = 190;
const PHONE = 761;
const SCENES = [
  { from: 0, stop: 0 },
  { from: 0.02, stop: 0.24 },
  { from: 0.26, stop: 0.39 },
  { from: 0.43, stop: 0.585 },
  { from: 0.65, stop: 0.8 },
  { from: 0.85, stop: 1 },
];
const PACE = 0.13;
const LONGEST_PLAY = 1.6;
const LONGEST_FRAME = 0.05;
const ARROWS: Record<string, [number, number]> = {
  ArrowUp: [0, -38],
  ArrowDown: [0, 38],
  ArrowLeft: [-38, 0],
  ArrowRight: [38, 0],
};
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const stopAt = (scrolled: number) => SCENES.findLast(({ from }) => scrolled >= from)?.stop ?? 0;

function invitationAt(p: number) {
  if (p < 0.02) return "Role para ver como funciona";
  return p < 0.97 ? "Continue rolando" : "Veja o resto do DiceNode";
}

function partsOf(root: HTMLElement) {
  const find = <Part extends HTMLElement>(selector: string) => {
    const part = root.querySelector<Part>(selector);
    if (!part) throw new Error(`abertura sem ${selector}`);
    return part;
  };
  return {
    opening: find("[data-abertura]"),
    stage: find("[data-palco]"),
    canvas: find<HTMLCanvasElement>("[data-palco] canvas"),
    handle: find("[data-lanterna]"),
    tip: find("[data-dica]"),
    cue: find("[data-adiante]"),
    invitation: find("[data-convite]"),
    advance: find("[data-avanco]"),
    map: find<HTMLImageElement>("[data-mapa]"),
    desk: find<HTMLImageElement>("[data-mestre]"),
    beats: [...root.querySelectorAll<HTMLElement>("[data-de]")].map((node) => ({
      node,
      from: Number(node.dataset.de),
      to: Number(node.dataset.ate),
      isVeil: node.matches(".veu"),
    })),
  };
}

export function startOpening(root: HTMLElement, onReady: () => void) {
  const page = document.documentElement;
  const { opening, stage, canvas, handle, tip, cue, invitation, advance, map, desk, beats } =
    partsOf(root);
  const lantern: Lantern = { spot: { x: 875, y: 475 }, trail: [] };
  let paint: ReturnType<typeof createPainter>;
  const leaving = new AbortController();
  const { signal } = leaving;
  let size: Frame = { w: 0, h: 0, ratio: 1 };
  let shown = 0;
  let target = 0;
  let scrolled = 0;
  let pace = PACE;
  let lastFrame = 0;
  let running = false;
  let camera: Camera = { k: 1, x: 0, y: 0 };
  let held: Point | null = null;

  const roadLength = () => opening.offsetHeight - innerHeight;
  const progress = () => clamp(-opening.getBoundingClientRect().top / roadLength());

  function placeHandle(p: number) {
    const grab = p < 0.06;
    handle.hidden = !grab;
    tip.hidden = !grab || lantern.trail.length > 0;
    if (!grab) return;
    const at = toScreen(camera, lantern.spot);
    const reach = Math.max(48, 25 * 2.4 * DESK.k * camera.k);
    handle.style.width = handle.style.height = `${reach}px`;
    handle.style.translate = `${at.x - reach / 2}px ${at.y - reach / 2}px`;
    tip.style.translate = `${Math.min(at.x + reach / 2 + 10, size.w - tip.offsetWidth - 12)}px ${at.y - reach / 2 - 26}px`;
  }

  function draw(p: number) {
    camera = paint(p, size);
    placeHandle(p);
  }

  function place(node: HTMLElement, seen: number, translate: string) {
    node.style.opacity = String(seen);
    node.style.visibility = seen > 0.01 ? "visible" : "hidden";
    node.style.translate = translate;
  }

  function risingCaptions(p: number) {
    const road = roadLength();
    const share = RISE / road;
    beats.forEach(({ node, from, to, isVeil }) => {
      if (isVeil) return;
      const first = from === 0;
      const enter = first ? 1 : span(p, from - share, from);
      const leaveLate = to >= 1 ? 0 : span(p, to - share, to);
      const leave = first ? span(p, 0, to) : leaveLate;
      const seen = enter * (1 - Math.min(1, leave * 1.5));
      place(node, seen, `0 ${(1 - enter) * RISE - leave * (first ? to * road : RISE)}px`);
    });
  }

  function captions(p: number) {
    advance.style.scale = `${scrolled} 1`;
    invitation.textContent = invitationAt(scrolled);
    const rising = size.w < PHONE && !calm.matches;
    if (rising) risingCaptions(scrolled);
    beats.forEach(({ node, from, to, isVeil }) => {
      if (rising && !isVeil) return;
      const enter = from === 0 ? 1 : span(p, from, from + 0.025);
      const leave = to >= 1 ? 0 : span(p, to - 0.02, to);
      const isStill = calm.matches || isVeil;
      place(
        node,
        enter * (1 - leave),
        isStill ? "none" : `0 ${(1 - settle(enter)) * 28 - leave * 20}px`,
      );
    });
  }

  function show(p: number) {
    shown = p;
    draw(p);
    captions(p);
    page.dataset.rolagem = p > 0.02 ? "andando" : "parada";
  }

  function step(now: number) {
    if (signal.aborted) return;
    const stride = pace * Math.min(LONGEST_FRAME, (now - lastFrame) / 1000);
    lastFrame = now;
    show(clamp(target, shown - stride, shown + stride));
    running = shown !== target;
    if (running) requestAnimationFrame(step);
  }

  function follow() {
    scrolled = progress();
    const stop = stopAt(scrolled);
    captions(shown);
    if (calm.matches) {
      if (stop === shown) return;
      target = stop;
      show(stop);
      canvas.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
      return;
    }
    if (stop === target) return;
    target = stop;
    pace = Math.max(PACE, Math.abs(target - shown) / LONGEST_PLAY);
    if (running) return;
    running = true;
    lastFrame = performance.now();
    requestAnimationFrame(step);
  }

  function fit() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (w === size.w && h === size.h && ratio === size.ratio) return;
    size = { w, h, ratio };
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    show(shown);
  }

  function light(x: number, y: number) {
    const { trail } = lantern;
    lantern.spot = { x: clamp(x, 160, 1440), y: clamp(y, 110, 890) };
    const last = trail.at(-1);
    if (!last || Math.hypot(last.x - lantern.spot.x, last.y - lantern.spot.y) > 32) {
      trail.push(lantern.spot);
    }
    if (trail.length > 160) trail.shift();
    draw(shown);
  }

  function listen() {
    handle.addEventListener(
      "pointerdown",
      (event) => {
        handle.setPointerCapture(event.pointerId);
        const at = toScreen(camera, lantern.spot);
        held = { x: event.clientX - at.x, y: event.clientY - at.y };
      },
      { signal },
    );
    handle.addEventListener(
      "pointermove",
      (event) => {
        if (!held) return;
        const at = toWorld(camera, { x: event.clientX - held.x, y: event.clientY - held.y });
        light(at.x, at.y);
      },
      { signal },
    );
    const release = () => (held = null);
    handle.addEventListener("pointerup", release, { signal });
    handle.addEventListener("pointercancel", release, { signal });
    handle.addEventListener(
      "keydown",
      (event) => {
        const move = ARROWS[event.key];
        if (!move) return;
        event.preventDefault();
        light(lantern.spot.x + move[0], lantern.spot.y + move[1]);
      },
      { signal },
    );
    cue.addEventListener(
      "click",
      (event) => {
        const next = SCENES.find(({ stop }) => stop > progress() + 0.02)?.stop;
        if (next === undefined) return;
        event.preventDefault();
        scrollTo({
          top: opening.offsetTop + next * roadLength(),
          behavior: calm.matches ? "instant" : "smooth",
        });
      },
      { signal },
    );
    addEventListener("scroll", follow, { passive: true, signal });
    calm.addEventListener("change", follow, { signal });
  }

  const resized = new ResizeObserver(fit);

  async function start() {
    await Promise.all([map.decode(), desk.decode()]);
    const [mapPixels, deskPixels] = await Promise.all([
      createImageBitmap(map),
      createImageBitmap(desk),
      document.fonts.load('700 26px "Courier Prime"', "Guilhermina"),
      document.fonts.load('700 13px "Libre Franklin"', "No ar"),
    ]);
    if (signal.aborted) return;
    paint = createPainter(canvas, {
      map: mapPixels,
      desk: deskPixels,
      lantern,
      isCalm: () => calm.matches,
    });
    fit();
    paint(0.7, size);
    await new Promise(requestAnimationFrame);
    if (signal.aborted) return;
    page.classList.add("viva");
    scrolled = progress();
    shown = target = stopAt(scrolled);
    show(shown);
    listen();
    resized.observe(stage);
    onReady();
  }
  start().catch(() => undefined);

  return () => {
    leaving.abort();
    resized.disconnect();
    page.classList.remove("viva");
    delete page.dataset.rolagem;
  };
}
