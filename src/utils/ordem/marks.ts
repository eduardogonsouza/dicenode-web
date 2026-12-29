import { diceFrom, type Dice } from "./sigil";

export const MARKS_WIDTH = 200;
export const MARKS_HEIGHT = 120;

const round = (value: number) => Math.round(value * 10) / 10;

const times = (count: number, draw: (index: number) => string) =>
  Array.from({ length: count }, (_, index) => draw(index)).join("");

const between = (dice: Dice, low: number, high: number) => low + dice() * (high - low);

function slash(x1: number, y1: number, x2: number, y2: number, width: number, bow = 0) {
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const [nx, ny] = [(y1 - y2) / length, (x2 - x1) / length];
  const side = (offset: number) =>
    `${round((x1 + x2) / 2 + nx * offset)} ${round((y1 + y2) / 2 + ny * offset)}`;
  const start = `${round(x1)} ${round(y1)}`;
  return `M${start}Q${side(bow + width)} ${round(x2)} ${round(y2)}Q${side(bow - width)} ${start}Z`;
}

const claws = (dice: Dice) =>
  times(4, (index) => {
    const x = 78 + index * 27 + between(dice, -4, 4);
    const reach = 104 - Math.abs(index - 1.5) * 18 + between(dice, -6, 6);
    return slash(x + 44, -4, x - 14, reach, between(dice, 3, 5), between(dice, 4, 10));
  });

const ripples = (dice: Dice) =>
  times(7, (index) => {
    const radius = 20 + index * 15;
    return times(4, (part) => {
      const from = 1.5 + part * 0.55 + between(dice, 0, 0.12);
      const to = from + between(dice, 0.35, 0.5);
      const at = (angle: number) =>
        [168 + radius * Math.cos(angle), 14 + radius * Math.sin(angle)] as const;
      const sagitta = radius * (1 - Math.cos((to - from) / 2));
      return slash(...at(from), ...at(to), 1.8, -2 * sagitta);
    });
  });

const writing = (dice: Dice) =>
  times(5, (row) =>
    times(12, (column) => {
      if (dice() < 0.18) return "";
      const [left, top] = [22 + column * 15 - row * 3, 6 + row * 21];
      return times(3, () =>
        slash(
          left + between(dice, 0, 9),
          top + between(dice, 0, 13),
          left + between(dice, 0, 9),
          top + between(dice, 0, 13),
          1.3,
          between(dice, -4, 4),
        ),
      );
    }),
  );

const bolts = (dice: Dice) =>
  times(3, (index) => {
    let [x, y] = [120 + index * 34, -4];
    return times(5 - (index % 2), (step) => {
      const nextX = x + (step % 2 ? 12 : -24) + between(dice, -5, 5);
      const nextY = y + (step % 2 ? 9 : 24) + between(dice, -3, 3);
      const drawn = slash(x, y, nextX, nextY, 3 - step * 0.4);
      [x, y] = [nextX, nextY];
      return drawn;
    });
  });

const cracks = (dice: Dice) =>
  times(3, (index) => {
    let [x, y] = [MARKS_WIDTH - 10 - index * 52, -3];
    return times(5, (step) => {
      const nextX = x - between(dice, -6, 20);
      const nextY = y + between(dice, 12, 26);
      const branch = dice() < 0.4 ? between(dice, 16, 30) : 0;
      const drawn =
        slash(x, y, nextX, nextY, 2.8 - step * 0.45) +
        (branch ? slash(nextX, nextY, nextX + branch, nextY + branch * dice(), 1.2) : "");
      [x, y] = [nextX, nextY];
      return drawn;
    });
  });

const MARKS: Record<string, (dice: Dice) => string> = {
  sangue: claws,
  morte: ripples,
  conhecimento: writing,
  energia: bolts,
  medo: cracks,
};

export const marksOf = (name: string, element: string) =>
  (MARKS[element] ?? claws)(diceFrom(`${name} marcas`));
