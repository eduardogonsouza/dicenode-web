import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { SceneCanvas } from "@/components/SceneCanvas";
import { useMediaQuery } from "@/hooks/browser";
import type { Point, TabletopScene } from "@/types/tabletop";
import {
  ENTRY_POSITIONS,
  entryScene,
  FIRST_LIGHTS,
  insideMap,
  LANTERN_TOKEN_ID,
  lightTrail,
  type Spot,
} from "@/utils/landing/lantern";
import { MansionPlan } from "./MansionPlan";

const WIDE_FRAMING = "0 0 1600 1000";
const TALL_FRAMING = "300 0 750 1000";
const TALL_QUERY = "(max-aspect-ratio: 1/1)";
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
  return matrix ? new DOMPoint(clientX, clientY).matrixTransform(matrix) : null;
}

const keepSelection = () => undefined;

export function EntryStage({ scene }: { scene: TabletopScene }) {
  const [positions, setPositions] = useState(ENTRY_POSITIONS);
  const [spots, setSpots] = useState<readonly Spot[]>(FIRST_LIGHTS);
  const [moved, setMoved] = useState(false);
  const drag = useRef<Drag | null>(null);
  const tall = useMediaQuery(TALL_QUERY);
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
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: token.id,
      pointerId: event.pointerId,
      offset: { x: token.x - at.x, y: token.y - at.y },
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
      event.preventDefault();
      move(token.id, { x: token.x + step.x, y: token.y + step.y });
    }
  };

  return (
    <div className="absolute inset-0 [z-index:-2] bg-bg select-none">
      <SceneCanvas
        className="block w-full h-full [&_[data-token-id]]:cursor-grab [&_[data-token-id]]:touch-none"
        scene={staged}
        audience="players"
        label="Mapa de demonstração. Arraste um token, ou use as setas, para iluminar."
        plan={<MansionPlan />}
        framing={tall ? TALL_FRAMING : WIDE_FRAMING}
        cover
        onSelect={keepSelection}
        onPointerDown={startDrag}
        onPointerMove={continueDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={moveWithKeys}
        overlay={
          !moved &&
          lantern && (
            <foreignObject
              x={lantern.x - TIP_WIDTH / 2}
              y={lantern.y + 84}
              width={TIP_WIDTH}
              height={TIP_HEIGHT}
              className="pointer-events-none overflow-visible"
              aria-hidden="true"
            >
              <p className="w-max mx-auto my-0 py-2 px-3 [font:600_var(--text-md)/1.3_var(--font-sans)] text-text bg-raised border border-solid border-line-strong rounded-sm shadow-md">
                Arraste a {lantern.name} para iluminar o mapa
              </p>
            </foreignObject>
          )
        }
      />
    </div>
  );
}
