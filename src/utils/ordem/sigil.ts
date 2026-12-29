export const SIGIL_SIZE = 64;

const CENTER = SIGIL_SIZE / 2;
const EDGE = 31;
const FNV_OFFSET = 2166136261;
const FNV_PRIME = 16777619;

export interface Sigil {
  bold: string;
  fine: string;
}

export type Dice = () => number;

export function diceFrom(text: string): Dice {
  let state = FNV_OFFSET;
  for (const letter of text) state = Math.imul(state ^ letter.charCodeAt(0), FNV_PRIME);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

const pick = <T>(dice: Dice, options: readonly T[]): T =>
  options[Math.floor(dice() * options.length)] as T;

const round = (value: number) => Math.round(value * 100) / 100;

function pointAt(radius: number, turn: number): [number, number] {
  const angle = (turn - 0.25) * 2 * Math.PI;
  return [CENTER + radius * Math.cos(angle), CENTER + radius * Math.sin(angle)];
}

function at(radius: number, turn: number) {
  const [x, y] = pointAt(radius, turn);
  return `${round(x)} ${round(y)}`;
}

const around = (count: number, draw: (turn: number) => string) =>
  Array.from({ length: count }, (_, index) => draw(index / count)).join("");

function penFrom(dice: Dice) {
  const shake = (amount: number) => (dice() * 2 - 1) * amount;

  const line = (from: [number, number], to: [number, number], past = 0) => {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [dx / length, dy / length];
    const bow = shake(length * 0.035);
    const [before, after] = [past * dice(), past * dice()];
    const start = `${round(from[0] - ux * before)} ${round(from[1] - uy * before)}`;
    const middle = `${round(from[0] + dx / 2 - uy * bow)} ${round(from[1] + dy / 2 + ux * bow)}`;
    const end = `${round(to[0] + ux * after)} ${round(to[1] + uy * after)}`;
    return `M${start}Q${middle} ${end}`;
  };

  const arc = (radius: number, from: number, to: number) => {
    const reach = round(radius + shake(0.4));
    return `M${at(reach, from)}A${reach} ${reach} 0 ${to - from > 0.5 ? 1 : 0} 1 ${at(radius, to)}`;
  };

  const ring = (radius: number) => {
    const start = dice();
    return arc(radius, start, start + 0.49) + arc(radius, start + 0.47, start + 1.03);
  };

  const star = (points: number, skip: number, radius: number, start = 0, past = 0) =>
    around(points, (turn) =>
      line(pointAt(radius, start + turn), pointAt(radius, start + turn + skip / points), past),
    );

  const rays = (count: number, from: number, to: number, start = 0) =>
    around(count, (turn) => line(pointAt(from, start + turn), pointAt(to, start + turn)));

  const thorns = (count: number, from: number, sweep: number) =>
    around(count, (turn) =>
      [sweep, -sweep]
        .map(
          (side) => `M${at(from, turn + side)}Q${at(from + 2, turn + side / 4)} ${at(EDGE, turn)}`,
        )
        .join(""),
    );

  const teeth = (count: number, inner: number) =>
    around(count, (turn) => {
      const valley = pointAt(inner, turn + 0.5 / count);
      return line(pointAt(EDGE, turn), valley) + line(valley, pointAt(EDGE, turn + 1 / count));
    });

  const brokenRing = (count: number, radius: number, gap: number) =>
    around(count, (turn) => arc(radius, turn + gap, turn + 1 / count - gap));

  const scratches = (count: number, radius: number) =>
    around(count, () => {
      const turn = dice();
      const lean = shake(0.02);
      return [turn, turn + 0.012]
        .map((side) =>
          line(pointAt(radius - 3 - dice() * 3, side), pointAt(EDGE - dice() * 2, side + lean)),
        )
        .join("");
    });

  return { line, ring, star, rays, thorns, teeth, brokenRing, scratches };
}

type Pen = ReturnType<typeof penFrom>;

const spiral = (radius: number, turns: number) =>
  `M${CENTER} ${CENTER}` +
  Array.from({ length: turns * 16 }, (_, index) => {
    const progress = (index + 1) / (turns * 16);
    return `L${at(radius * progress, progress * turns)}`;
  }).join("");

const eye = (width: number, pen: Pen) =>
  `M${at(width, 0.75)}Q${at(width, 0)} ${at(width, 0.25)}Q${at(width, 0.5)} ${at(width, 0.75)}` +
  pen.ring(width * 0.28);

type Frame = (dice: Dice, pen: Pen) => Sigil & { room: number };

const FRAMES: Record<string, Frame> = {
  sangue: (dice, pen) => {
    const count = pick(dice, [3, 5, 6, 7]);
    return {
      bold: pen.thorns(count, 20, pick(dice, [0.05, 0.06, 0.07])) + pen.ring(20),
      fine: pen.rays(count, 20, 26, 0.5 / count),
      room: 20,
    };
  },
  morte: (dice, pen) => {
    const count = pick(dice, [2, 3, 4, 5]);
    return {
      bold: pen.brokenRing(count, 30, pick(dice, [0.02, 0.035, 0.05])),
      fine: pen.brokenRing(count * 2, 26, 0.015),
      room: 23,
    };
  },
  conhecimento: (dice, pen) => ({
    bold: pen.ring(30),
    fine: pen.ring(26) + pen.rays(pick(dice, [12, 16, 20]), 26, 30),
    room: 26,
  }),
  energia: (dice, pen) => {
    const count = pick(dice, [7, 8, 9, 11]);
    return { bold: pen.teeth(count, 23), fine: pen.ring(21), room: 21 };
  },
  medo: (dice, pen) => {
    const count = pick(dice, [4, 6, 8]);
    return {
      bold: pen.ring(24) + pen.rays(count, 24, EDGE),
      fine: pen.brokenRing(count, 28, pick(dice, [0.02, 0.03])),
      room: 24,
    };
  },
};

const plainFrame: Frame = (dice, pen) => ({
  bold: pen.ring(28),
  fine: pen.rays(pick(dice, [4, 5, 6, 8]), 28, EDGE),
  room: 28,
});

const STARS = [
  [3, 1],
  [4, 1],
  [5, 2],
  [7, 2],
  [7, 3],
  [8, 2],
  [8, 3],
  [9, 4],
] as const;

const CORES = [
  (radius: number, pen: Pen) => pen.ring(radius * 0.8),
  (radius: number, pen: Pen) => pen.star(3, 1, radius),
  (radius: number, pen: Pen) => pen.star(3, 1, radius, 0.5),
  (radius: number, pen: Pen) => pen.star(4, 1, radius),
  (radius: number, pen: Pen) => eye(radius, pen),
  (radius: number) => spiral(radius, 2),
  (radius: number, pen: Pen) => pen.rays(4, 0, radius),
] as const;

export const symbolKey = (name: string, element: string | null) => `${element ?? ""}:${name}`;

export function symbolSource(key: string) {
  const [element = "", ...name] = key.split(":");
  return { element, name: name.join(":") };
}

export function sigilOf(name: string, element: string | null): Sigil {
  const dice = diceFrom(name);
  const pen = penFrom(diceFrom(`${name} à mão`));
  const frame = ((element && FRAMES[element]) || plainFrame)(dice, pen);
  const [points, skip] = pick(dice, STARS);
  const flipped = dice() < 0.5 ? 0.5 : 0;
  const second = pick(dice, [3, 4, 5]);
  const inner = frame.room * pick(dice, [0.5, 0.58]);
  const core = pick(dice, CORES);
  return {
    bold:
      frame.bold + pen.star(points, skip, frame.room, flipped, 1.6) + core(frame.room * 0.3, pen),
    fine:
      frame.fine +
      pen.star(points, skip, frame.room - 0.8, flipped, 3) +
      pen.star(second, 1, inner, flipped + 0.5 / second, 1.5) +
      pen.scratches(4, frame.room),
  };
}
