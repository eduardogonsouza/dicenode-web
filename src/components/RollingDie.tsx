import { useEffect, useRef } from "react";
import { useCalmMotion } from "@/hooks/useCalmMotion";
import { LogoDie } from "./Logo";

const DIE_SHADOW = "fill-bg stroke-none";
const DIE_FACE =
  "[font:400_var(--text-display-sm)_var(--font-stencil)] fill-current stroke-none [text-anchor:middle] [dominant-baseline:central]";

const CENTER = 32;
const SIDES = 20;
const TURNS = 6;
const ROLL_MS = 1800;
const HOLD_MS = 500;
const DEGREES_PER_FACE = 45;
const MAX_BLUR = 1.4;
const TUMBLE = 0.3;
const SHAKE = 2.5;
const GHOST_LAG = [28, 56];
const DIE_ID = "loading-die";
const BLUR_ID = "loading-die-blur";
const MAX_FACE_BLUR = 3.5;
const FACE_BLUR_ID = "loading-face-blur";

const CLIP_ID = "loading-table";
const TABLE_RADIUS = 21.5;
const THROW_DISTANCE = 44;
const HOP = 9;
const HOPS = 3;
const SHADOW_RX = 13;
const SETTLE_DEGREES = 6;
const EXIT_MS = 500;
const EXIT_DEGREES = 220;
const CYCLE_MS = ROLL_MS + HOLD_MS + EXIT_MS;

interface Pose {
  degrees: number;
  speed: number;
  x: number;
  lift: number;
}

function poseAt(elapsed: number): Pose {
  const progress = Math.min(1, elapsed / ROLL_MS);
  const left = 1 - progress;
  const resting = Math.max(0, elapsed - ROLL_MS);
  const settle = SETTLE_DEGREES * Math.exp(-resting / 90) * Math.sin(resting / 35);
  const leaving = Math.max(0, elapsed - ROLL_MS - HOLD_MS) / EXIT_MS;
  return {
    degrees:
      TURNS * 360 * (1 - left ** 3) + (resting > 0 ? settle : 0) + EXIT_DEGREES * leaving ** 2,
    speed: left ** 2 + 0.5 * leaving ** 2,
    x: -THROW_DISTANCE * left ** 2.5 + THROW_DISTANCE * leaving ** 2,
    lift: HOP * left ** 1.5 * Math.abs(Math.sin(progress * Math.PI * HOPS)),
  };
}

function otherNumber(current: number) {
  const next = 1 + Math.floor(Math.random() * (SIDES - 1));
  return next >= current ? next + 1 : next;
}

export function RollingDie() {
  const calm = useCalmMotion();
  const die = useRef<SVGGElement>(null);
  const face = useRef<SVGTextElement>(null);
  const blur = useRef<SVGFEGaussianBlurElement>(null);
  const faceBlur = useRef<SVGFEGaussianBlurElement>(null);
  const shadow = useRef<SVGEllipseElement>(null);
  const ghosts = useRef<(SVGUseElement | null)[]>([]);

  useEffect(() => {
    const show = (value: number) => {
      if (face.current) face.current.textContent = String(value);
    };
    const draw = ({ degrees, speed, x, lift }: Pose) => {
      const wobble = TUMBLE * speed;
      const scaleX = 1 - wobble * Math.abs(Math.sin((degrees * Math.PI) / 90));
      const scaleY = 1 - wobble * Math.abs(Math.cos((degrees * Math.PI) / 120));
      const dieX = CENTER + x + SHAKE * speed * Math.sin(degrees / 7);
      const dieY = CENTER - lift + SHAKE * speed * Math.cos(degrees / 11);
      die.current?.setAttribute(
        "transform",
        `translate(${dieX} ${dieY}) rotate(${degrees}) scale(${scaleX} ${scaleY}) translate(${-CENTER} ${-CENTER})`,
      );
      blur.current?.setAttribute("stdDeviation", String(MAX_BLUR * speed));
      faceBlur.current?.setAttribute("stdDeviation", String(MAX_FACE_BLUR * Math.sqrt(speed)));
      ghosts.current.forEach((ghost, index) => {
        const lag = (GHOST_LAG[index] ?? 0) * speed;
        ghost?.setAttribute(
          "transform",
          `translate(${-lag / 6} 0) rotate(${-lag} ${dieX} ${dieY})`,
        );
        ghost?.setAttribute("opacity", String((index ? 0.12 : 0.25) * speed));
      });
      const shadowScale = 1 - lift / (HOP * 2.5);
      shadow.current?.setAttribute("cx", String(CENTER + x));
      shadow.current?.setAttribute("rx", String(SHADOW_RX * shadowScale));
      shadow.current?.setAttribute("opacity", String(0.35 * shadowScale));
    };

    show(SIDES);
    draw(poseAt(ROLL_MS));
    if (calm) return;

    let shown = SIDES;
    let step = Math.floor((TURNS * 360) / DEGREES_PER_FACE);
    let startedAt: number | null = null;
    let frame = 0;

    const tick = (now: number) => {
      startedAt ??= now - ROLL_MS;
      if (now - startedAt >= CYCLE_MS) {
        startedAt = now;
        step = 0;
      }
      const elapsed = now - startedAt;
      const pose = poseAt(elapsed);
      const reached = Math.floor(pose.degrees / DEGREES_PER_FACE);
      if (elapsed < ROLL_MS && reached !== step) {
        step = reached;
        shown = otherNumber(shown);
        show(shown);
      }
      draw(pose);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [calm]);

  return (
    <>
      <filter id={BLUR_ID} x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur ref={blur} stdDeviation="0" />
      </filter>
      <filter id={FACE_BLUR_ID} x="-100%" y="-100%" width="300%" height="300%">
        <feGaussianBlur ref={faceBlur} stdDeviation="0" />
      </filter>
      <clipPath id={CLIP_ID}>
        <circle cx={CENTER} cy={CENTER} r={TABLE_RADIUS} />
      </clipPath>
      <g clipPath={`url(#${CLIP_ID})`}>
        <ellipse
          ref={shadow}
          className={DIE_SHADOW}
          cx={CENTER}
          cy={CENTER + 19}
          rx={SHADOW_RX}
          ry={2.2}
        />
        {GHOST_LAG.map((lag, index) => (
          <use
            key={lag}
            ref={(node) => {
              ghosts.current[index] = node;
            }}
            href={`#${DIE_ID}`}
            opacity="0"
          />
        ))}
        <g id={DIE_ID} ref={die} filter={`url(#${BLUR_ID})`}>
          <LogoDie face={false} />
          <text
            ref={face}
            className={DIE_FACE}
            x={CENTER}
            y={CENTER}
            filter={`url(#${FACE_BLUR_ID})`}
          />
        </g>
      </g>
    </>
  );
}
