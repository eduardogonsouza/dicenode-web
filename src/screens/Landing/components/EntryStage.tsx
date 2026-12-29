import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { SceneCanvas } from "@/components/SceneCanvas";
import { useMediaQuery } from "@/hooks/browser";
import type { Point, TabletopScene } from "@/types/tabletop";
import {
  ENTRY_POSITIONS,
  ENTRY_SCALE,
  entryScene,
  FIRST_LIGHTS,
  insideMap,
  LANTERN_TOKEN_ID,
  lightRadius,
  lightTrail,
  type Spot,
} from "@/utils/landing/lantern";
import { ReceptionMap } from "./ReceptionMap";

const WIDE_FRAMING = "-224 9.6 2016 1260.8";
const UPRIGHT_FRAMING = "198.4 -139.2 1169.6 1560";
const PHONE_FRAMING = "656 148.8 736 1590.4";
const ENTRY_TRANSFORM = `scale(${ENTRY_SCALE})`;
const PHONE_QUERY = "(max-width: 760px)";
const UPRIGHT_QUERY = "(min-width: 761px) and (orientation: portrait)";
const WIDE_VIEW = { framing: WIDE_FRAMING, tip: { x: 717, y: 328 } };
const UPRIGHT_VIEW = { framing: UPRIGHT_FRAMING, tip: { x: 495, y: 324 } };
const PHONE_VIEW = { framing: PHONE_FRAMING, tip: { x: 456, y: 299 } };
const FOG_AREA = { x: -2000, y: -2000, width: 5200, height: 4800 };
const LANTERN_SELECTION: ReadonlySet<string> = new Set([LANTERN_TOKEN_ID]);
const KEY_STEP = 30;
const TIP_WIDTH = 300;
const TIP_HEIGHT = 48;

const ARROWS: Readonly<Record<string, Point>> = {
  ArrowUp: { x: 0, y: -KEY_STEP },
  ArrowDown: { x: 0, y: KEY_STEP },
  ArrowLeft: { x: -KEY_STEP, y: 0 },
  ArrowRight: { x: KEY_STEP, y: 0 },
};

interface Drag {
  id: string;
  pointerId: number;
  offset: Point;
}

function tokenIdAt(target: EventTarget) {
  return target instanceof Element
    ? (target.closest<SVGGElement>("[data-token-id]")?.dataset.tokenId ?? null)
    : null;
}

function pointOnMap(svg: SVGSVGElement, { clientX, clientY }: PointerEvent): Point | null {
  const matrix = svg.getScreenCTM()?.inverse();
  return matrix ? toMap(new DOMPoint(clientX, clientY).matrixTransform(matrix)) : null;
}

function toMap({ x, y }: Point): Point {
  return { x: x / ENTRY_SCALE, y: y / ENTRY_SCALE };
}

const keepSelection = () => undefined;

function SoftFog({ spots }: { spots: readonly Spot[] }) {
  return (
    <g aria-hidden="true" pointerEvents="none">
      <filter id="entry-soft" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation={16} />
      </filter>
      <mask id="entry-fog" maskUnits="userSpaceOnUse" {...FOG_AREA}>
        <rect {...FOG_AREA} fill="white" />
        <g filter="url(#entry-soft)">
          {spots.map(({ x, y }, index) => (
            <circle key={index} cx={x} cy={y} r={lightRadius(index)} fill="black" />
          ))}
        </g>
      </mask>
      <rect {...FOG_AREA} fill="var(--bg)" mask="url(#entry-fog)" />
    </g>
  );
}

export function EntryStage({ scene }: { scene: TabletopScene }) {
  const [positions, setPositions] = useState(ENTRY_POSITIONS);
  const [spots, setSpots] = useState<readonly Spot[]>(FIRST_LIGHTS);
  const [moved, setMoved] = useState(false);
  const drag = useRef<Drag | null>(null);
  const phone = useMediaQuery(PHONE_QUERY);
  const upright = useMediaQuery(UPRIGHT_QUERY);
  const view = phone ? PHONE_VIEW : upright ? UPRIGHT_VIEW : WIDE_VIEW;
  const staged = useMemo(() => entryScene(scene, positions, spots), [scene, positions, spots]);
  const lantern = staged.tokens.find((token) => token.id === LANTERN_TOKEN_ID);

  const move = (id: string, to: Point) => {
    const at = insideMap(to);
    setPositions((current) => ({ ...current, [id]: at }));
    setSpots((current) => lightTrail(current, at));
    setMoved(true);
  };

  const startDrag = (event: PointerEvent<SVGSVGElement>) => {
    const token = staged.tokens.find(({ id }) => id === tokenIdAt(event.target));
    const at = pointOnMap(event.currentTarget, event);
    if (!token || !at || event.button !== 0) {
      return;
    }
    const from = toMap(token);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: token.id,
      pointerId: event.pointerId,
      offset: { x: from.x - at.x, y: from.y - at.y },
    };
  };

  const continueDrag = (event: PointerEvent<SVGSVGElement>) => {
    const held = drag.current;
    const at = held?.pointerId === event.pointerId && pointOnMap(event.currentTarget, event);
    if (held && at) {
      move(held.id, { x: at.x + held.offset.x, y: at.y + held.offset.y });
    }
  };

  const endDrag = () => {
    drag.current = null;
  };

  const moveWithKeys = (event: KeyboardEvent<SVGSVGElement>) => {
    const step = ARROWS[event.key];
    const token = staged.tokens.find(({ id }) => id === tokenIdAt(event.target));
    if (step && token) {
      const from = toMap(token);
      event.preventDefault();
      move(token.id, { x: from.x + step.x, y: from.y + step.y });
    }
  };

  return (
    <div className="absolute inset-0 [z-index:-2] bg-bg select-none">
      <SceneCanvas
        className="block w-full h-full [&_[data-token-id]]:cursor-grab [&_[data-token-id]]:touch-none"
        scene={staged}
        audience="players"
        label="Mapa de demonstração. Arraste um token, ou use as setas, para iluminar."
        plan={
          <g transform={ENTRY_TRANSFORM}>
            <ReceptionMap />
          </g>
        }
        framing={view.framing}
        cover
        selection={LANTERN_SELECTION}
        onSelect={keepSelection}
        onPointerDown={startDrag}
        onPointerMove={continueDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={moveWithKeys}
        overlay={
          <g transform={ENTRY_TRANSFORM}>
            <SoftFog spots={spots} />
            {!moved && lantern && (
              <foreignObject
                {...view.tip}
                width={TIP_WIDTH}
                height={TIP_HEIGHT}
                className="pointer-events-none overflow-visible"
                aria-hidden="true"
              >
                <p className="w-max m-0 py-2 px-3 [font:600_var(--text-sm)/1.45_var(--font-sans)] max-md:text-[length:var(--text-lg)] text-text bg-raised border border-solid border-line-strong rounded-sm shadow-md">
                  Arraste a {lantern.name} para iluminar o mapa
                </p>
              </foreignObject>
            )}
          </g>
        }
      />
    </div>
  );
}
