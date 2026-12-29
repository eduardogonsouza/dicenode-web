import type { ReactNode } from "react";

const CELL = 40;
const EDGE = "#0a0d0f";
const BOOKS = ["#a3505a", "#c49a5a", "#5f7f8e", "#7c6a9c"];

const FLOORS = {
  wood: "#4b3a2d",
  rug: "#47293a",
  stone: "#3a3a42",
  tile: "#36434a",
  dirt: "#3d3229",
} as const;

type Floor = keyof typeof FLOORS;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const box = (x: number, y: number, w: number, h: number): Box => ({
  x: x * CELL,
  y: y * CELL,
  w: w * CELL,
  h: h * CELL,
});

const ROOMS: readonly (Box & { floor: Floor })[] = [
  { ...box(2, 2, 12, 9), floor: "wood" },
  { ...box(14, 2, 14, 6), floor: "rug" },
  { ...box(14, 8, 14, 3), floor: "stone" },
  { ...box(2, 11, 9, 7), floor: "stone" },
  { ...box(11, 11, 9, 7), floor: "tile" },
  { ...box(20, 11, 8, 7), floor: "dirt" },
];

const DOORS = [
  { x: 560, y: 360, upright: true },
  { x: 240, y: 440, upright: false },
  { x: 640, y: 320, upright: false },
  { x: 600, y: 440, upright: false },
  { x: 920, y: 440, upright: false },
  { x: 560, y: 200, upright: true },
  { x: 80, y: 240, upright: true },
];

const TABLES = [box(5, 4, 4, 2), box(19, 5, 3, 1.4), box(13.5, 13.3, 3.5, 1.5)];
const SHELVES = [box(15, 2.3, 5, 0.8), box(21, 2.3, 6, 0.8), box(11.3, 17, 6, 0.7)];
const BENCHES = [box(3.5, 13.5, 5, 0.6), box(3.5, 15, 5, 0.6)];
const CRATES = [box(21, 15.5, 1.4, 1.4), box(22.6, 16, 1, 1), box(25.6, 12, 1.6, 1.6)];
const ROUNDS = [
  { x: 420, y: 300, r: 44 },
  { x: 240, y: 488, r: 24 },
];

const LIGHTS = [
  { x: 320, y: 200, r: 204, color: "#ffc977" },
  { x: 840, y: 200, r: 204, color: "#ffb463" },
  { x: 240, y: 560, r: 153, color: "#b98cff" },
  { x: 600, y: 560, r: 170, color: "#ffd9a0" },
];

const lightId = (index: number) => `reception-light-${index}`;

interface FloorPatternProps {
  id: Floor | "cells";
  size: [number, number];
  children: ReactNode;
}

function FloorPattern({ id, size, children }: FloorPatternProps) {
  return (
    <pattern
      id={`reception-${id}`}
      width={size[0]}
      height={size[1]}
      patternUnits="userSpaceOnUse"
      fill="none"
    >
      {children}
    </pattern>
  );
}

function MapDefs() {
  return (
    <defs>
      <FloorPattern id="wood" size={[80, 20]}>
        <path d="M0 0H80M0 10H80M30 0V10M62 10V20" stroke="#00000045" strokeWidth={1.5} />
      </FloorPattern>
      <FloorPattern id="rug" size={[40, 40]}>
        <path d="M20 4 36 20 20 36 4 20Z" stroke="#ffffff12" strokeWidth={2} />
      </FloorPattern>
      <FloorPattern id="stone" size={[60, 40]}>
        <path d="M0 0H60M0 20H60M20 0V20M50 20V40" stroke="#00000050" strokeWidth={2} />
      </FloorPattern>
      <FloorPattern id="tile" size={[20, 20]}>
        <path d="M0 0H20V20" stroke="#00000040" strokeWidth={1.5} />
      </FloorPattern>
      <FloorPattern id="dirt" size={[50, 50]}>
        <circle cx={12} cy={9} r={3} fill="#0003" />
        <circle cx={38} cy={30} r={4} fill="#0003" />
        <circle cx={20} cy={42} r={2} fill="#fff1" />
      </FloorPattern>
      <FloorPattern id="cells" size={[40, 40]}>
        <path d="M0 0H40M0 0V40" stroke="#ffffff17" />
      </FloorPattern>
      {LIGHTS.map(({ color }, index) => (
        <radialGradient key={lightId(index)} id={lightId(index)}>
          <stop stopColor={color} stopOpacity={0.5} />
          <stop offset={0.45} stopColor={color} stopOpacity={0.2} />
          <stop offset={1} stopColor={color} stopOpacity={0} />
        </radialGradient>
      ))}
    </defs>
  );
}

function Table({ x, y, w, h }: Box) {
  return (
    <>
      {[0.25, 0.75].map((part) => (
        <g key={part} fill="#5d4532">
          <rect x={x + w * part - 9} y={y - 15} width={18} height={16} rx={4} />
          <rect x={x + w * part - 9} y={y + h - 1} width={18} height={16} rx={4} />
        </g>
      ))}
      <rect x={x} y={y} width={w} height={h} rx={5} fill="#8a6748" stroke="#0006" strokeWidth={2} />
    </>
  );
}

function Shelf({ x, y, w, h }: Box) {
  const books = Math.floor((w / CELL) * 3);
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill="#5a3f2b" stroke="#0008" strokeWidth={2} />
      {Array.from({ length: books }, (_, step) => (
        <rect
          key={step}
          x={x + 4 + step * 13}
          y={y + 5}
          width={9}
          height={h - 10}
          fill={BOOKS[step % BOOKS.length]}
          opacity={0.75}
        />
      ))}
    </>
  );
}

function Crate({ x, y, w, h }: Box) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={3} fill="#7d6242" stroke="#0008" strokeWidth={3} />
      <path d={`M${x} ${y}l${w} ${h}M${x + w} ${y}l${-w} ${h}`} stroke="#0005" strokeWidth={3} />
    </>
  );
}

export function ReceptionMap() {
  return (
    <g aria-hidden="true">
      <MapDefs />
      <rect x={-2000} y={-2000} width={5200} height={4800} fill="#0b1012" />
      {ROOMS.map(({ x, y, w, h, floor }) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width={w} height={h} fill={FLOORS[floor]} />
          <rect x={x} y={y} width={w} height={h} fill={`url(#reception-${floor})`} />
        </g>
      ))}
      {TABLES.map((table) => (
        <Table key={table.x} {...table} />
      ))}
      {SHELVES.map((shelf) => (
        <Shelf key={shelf.x} {...shelf} />
      ))}
      {BENCHES.map(({ x, y, w, h }) => (
        <rect
          key={y}
          x={x}
          y={y}
          width={w}
          height={h}
          rx={4}
          fill="#76573d"
          stroke="#0007"
          strokeWidth={2}
        />
      ))}
      {ROUNDS.map(({ x, y, r }) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill="#6d6470" stroke="#0007" strokeWidth={3} />
          <circle cx={x - r / 5} cy={y - r / 5} r={r * 0.6} fill="#ffffff10" />
        </g>
      ))}
      {CRATES.map((crate) => (
        <Crate key={crate.x} {...crate} />
      ))}
      {ROOMS.map(({ x, y, w, h }) => (
        <g key={`${x}-${y}`} fill="none">
          <rect x={x} y={y} width={w} height={h} stroke={EDGE} strokeWidth={16} />
          <rect x={x} y={y} width={w} height={h} stroke="#8f8799" strokeWidth={7} />
        </g>
      ))}
      {DOORS.map(({ x, y, upright }) => (
        <rect
          key={`${x}-${y}`}
          x={upright ? x - 7 : x}
          y={upright ? y : y - 7}
          width={upright ? 14 : 48}
          height={upright ? 48 : 14}
          rx={3}
          fill="#c79358"
          stroke={EDGE}
          strokeWidth={3}
        />
      ))}
      <g className="mix-blend-screen">
        {LIGHTS.map(({ x, y, r }, index) => (
          <circle key={lightId(index)} cx={x} cy={y} r={r} fill={`url(#${lightId(index)})`} />
        ))}
      </g>
      <rect width={1200} height={800} fill="url(#reception-cells)" />
    </g>
  );
}
