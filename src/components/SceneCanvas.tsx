import {
  memo,
  useId,
  type CSSProperties,
  type DOMAttributes,
  type ReactNode,
  type Ref,
} from "react";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/utils/tabletop/model/limits";
import { getTabletopStackEntries } from "@/utils/tabletop/model/stack";
import type { Audience } from "@/types/editor";
import type { LiveImageStatus } from "@/types/live";
import type { TabletopScene, TabletopStackEntry, TokenDisplay } from "@/types/tabletop";
import { canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import { FogLayer } from "@/components/FogLayer";
import { MarkLayer } from "@/components/MarkLayer";
import { ObjectMark } from "@/components/ObjectMark";
import { Rulers } from "@/components/Rulers";
import { TokenMark, type SelectEntity } from "@/components/TokenMark";
import type { TokenImage } from "@/hooks/tabletop/useTokenVariants";
import { OFF_WORLD_REACH, RULER_SIZE } from "@/utils/tabletop/stage/viewport";

const NO_SELECTION: ReadonlySet<string> = new Set();
const NO_IMAGES: ReadonlyMap<string, string | null> = new Map();
const NO_IMAGE_STATUS: ReadonlyMap<string, LiveImageStatus> = new Map();
const NO_TOKEN_IMAGES: ReadonlyMap<string, TokenImage> = new Map();
const NO_GLIDE: ReadonlySet<string> = new Set();
const MASTER_DARKNESS = 0.6;
const FULL_DISPLAY: TokenDisplay = { conditionIcons: true, auras: true };
const GRAIN_TILE = 96;
const GRAIN_LAYERS = [
  { opacity: 0.03, count: 140, seed: 11 },
  { opacity: 0.055, count: 95, seed: 29 },
  { opacity: 0.085, count: 45, seed: 53 },
].map(({ opacity, count, seed }) => {
  let state = seed;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  const d = Array.from({ length: count }, () => {
    const x = Math.floor(next() * GRAIN_TILE);
    const y = Math.floor(next() * GRAIN_TILE);
    const w = next() > 0.7 ? 2 : 1;
    const h = next() > 0.7 ? 2 : 1;
    return `M${x} ${y}h${w}v${h}h-${w}z`;
  }).join("");
  return { opacity, d };
});

const FIT: Record<TabletopScene["background"]["fit"], string> = {
  cover: "xMidYMid slice",
  contain: "xMidYMid meet",
  stretch: "none",
};

interface SceneLayersProps {
  scene: TabletopScene;
  audience: Audience;
  plan?: ReactNode;
  rulers: boolean;
  selection: ReadonlySet<string>;
  objectImages: ReadonlyMap<string, string | null>;
  tokenImages: ReadonlyMap<string, TokenImage>;
  glidingTokens: ReadonlySet<string>;
  tokenImageStatus: ReadonlyMap<string, LiveImageStatus>;
  objectImageStatus: ReadonlyMap<string, LiveImageStatus>;
  display: TokenDisplay;
  onSelect?: SelectEntity;
}

type PointerHandlers = Pick<
  DOMAttributes<SVGSVGElement>,
  "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onPointerLeave"
>;

interface SceneCanvasProps extends Partial<SceneLayersProps>, PointerHandlers {
  scene: TabletopScene;
  audience: Audience;
  label: string;
  overlay?: ReactNode;
  framing?: string;
  zoom?: number;
  cover?: boolean;
  className?: string;
  ref?: Ref<SVGSVGElement>;
}

function OffWorld({ gridId, gridOpacity }: { gridId: string; gridOpacity: number }) {
  const reach = {
    x: -OFF_WORLD_REACH,
    y: -OFF_WORLD_REACH,
    width: OFF_WORLD_REACH * 2,
    height: OFF_WORLD_REACH * 2,
  };
  return (
    <g aria-hidden="true">
      <rect {...reach} fill={canvasTheme.rulerBand} />
      <rect {...reach} fill={`url(#${gridId})`} opacity={gridOpacity * 0.35} />
    </g>
  );
}

function GridPattern({ id, grid }: { id: string; grid: TabletopScene["grid"] }) {
  const paint = { fill: "none", stroke: grid.color, strokeWidth: 1.5 };
  if (grid.kind === "square") {
    return (
      <pattern id={id} width={grid.size} height={grid.size} patternUnits="userSpaceOnUse">
        <path d={`M${grid.size} 0H0V${grid.size}`} {...paint} />
      </pattern>
    );
  }
  const width = grid.size;
  const radius = width / Math.sqrt(3);
  const half = width / 2;
  return (
    <pattern
      id={id}
      x={-half}
      y={-radius}
      width={width}
      height={radius * 3}
      patternUnits="userSpaceOnUse"
      patternTransform={grid.kind === "hex-flat" ? "rotate(90)" : undefined}
    >
      <path
        d={`M${half} 0L${width} ${radius / 2}V${radius * 1.5}L${half} ${radius * 2}L0 ${radius * 1.5}V${radius / 2}ZM${half} ${radius * 2}V${radius * 3}`}
        {...paint}
      />
    </pattern>
  );
}

function viewBox(rulers: boolean) {
  const margin = rulers ? RULER_SIZE : 0;
  return `${-margin} ${-margin} ${WORLD_WIDTH + margin} ${WORLD_HEIGHT + margin}`;
}

const SceneLayers = memo(function SceneLayers({
  scene,
  audience,
  plan,
  rulers,
  selection,
  objectImages,
  tokenImages,
  glidingTokens,
  tokenImageStatus,
  objectImageStatus,
  display,
  onSelect,
}: SceneLayersProps) {
  const prefix = useId().replace(/[^a-zA-Z0-9-]/g, "");
  const ids = {
    glow: `${prefix}-glow`,
    grid: `${prefix}-grid`,
    wax: `${prefix}-wax`,
    grain: `${prefix}-grain`,
    fog: `${prefix}-fog`,
    explored: `${prefix}-explored`,
    circle: `${prefix}-circle`,
    light: `${prefix}-light`,
    lit: `${prefix}-lit`,
  };
  const forPlayers = audience === "players";
  const numbers = new Map(scene.tokens.map((token, index) => [token.id, index + 1]));
  const entries = getTabletopStackEntries(scene).filter(
    (entry) => !forPlayers || entry.entity.visible,
  );
  const renderEntry = (entry: TabletopStackEntry) =>
    entry.kind === "token" ? (
      <TokenMark
        key={entry.entity.id}
        token={entry.entity}
        number={numbers.get(entry.entity.id) ?? 0}
        selected={selection.has(entry.entity.id)}
        showHp={!forPlayers || entry.entity.hpHiddenFromPlayers !== true}
        circleClip={ids.circle}
        showConditions={display.conditionIcons}
        auraRadius={
          display.auras && entry.entity.aura
            ? (entry.entity.aura.meters / scene.grid.metersPerCell) * scene.grid.size +
              entry.entity.size / 2
            : 0
        }
        imageStatus={tokenImageStatus.get(entry.entity.id)}
        imageHref={tokenImages.get(entry.entity.id)?.href ?? null}
        framing={tokenImages.get(entry.entity.id)?.framing}
        glide={glidingTokens.has(entry.entity.id)}
        onSelect={onSelect}
      />
    ) : (
      <ObjectMark
        key={entry.entity.id}
        object={entry.entity}
        image={objectImages.get(entry.entity.libraryId) ?? null}
        selected={selection.has(entry.entity.id)}
        imageStatus={objectImageStatus.get(entry.entity.libraryId)}
        onSelect={onSelect}
      />
    );
  const world = { width: WORLD_WIDTH, height: WORLD_HEIGHT };
  const cell = scene.grid.size;
  const { background, lighting } = scene;
  const darkness = lighting.darkness * (forPlayers ? 1 : MASTER_DARKNESS);
  const lights = scene.tokens.flatMap((token) =>
    token.light && token.visible
      ? [
          {
            id: token.id,
            x: token.x,
            y: token.y,
            r: (token.light.meters / scene.grid.metersPerCell) * cell + token.size / 2,
          },
        ]
      : [],
  );

  const lightsKey = lights
    .map(
      (light) => `${light.id}:${Math.round(light.x)},${Math.round(light.y)},${Math.round(light.r)}`,
    )
    .join("|");

  return (
    <>
      <defs>
        <radialGradient id={ids.glow} cx="50%" cy="40%" r="75%">
          <stop offset="0%" stopColor={canvasTheme.boardGlow} />
          <stop offset="60%" stopColor={background.color} />
          <stop offset="100%" stopColor={canvasTheme.rulerBand} />
        </radialGradient>
        <GridPattern id={ids.grid} grid={scene.grid} />
        <clipPath id={ids.circle} clipPathUnits="objectBoundingBox">
          <circle cx={0.5} cy={0.5} r={0.5} />
        </clipPath>
        <filter id={ids.wax} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.45" numOctaves={2} result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale={7} />
        </filter>
        <pattern
          id={ids.grain}
          width={GRAIN_TILE}
          height={GRAIN_TILE}
          patternUnits="userSpaceOnUse"
        >
          {GRAIN_LAYERS.map((layer) => (
            <path
              key={layer.opacity}
              d={layer.d}
              fill={canvasTheme.fogGrain}
              fillOpacity={layer.opacity}
            />
          ))}
        </pattern>
      </defs>

      {rulers && (
        <>
          <OffWorld gridId={ids.grid} gridOpacity={scene.grid.visible ? scene.grid.opacity : 0} />
          <Rulers cellSize={cell} />
        </>
      )}
      <rect {...world} fill={`url(#${ids.glow})`} />
      {background.imageDataUrl && (
        <image
          href={background.imageDataUrl}
          {...world}
          preserveAspectRatio={FIT[background.fit]}
          aria-hidden="true"
        />
      )}
      {plan}
      {scene.grid.visible && (
        <rect {...world} fill={`url(#${ids.grid})`} opacity={scene.grid.opacity} />
      )}
      {entries.filter((entry) => entry.entity.visible).map(renderEntry)}
      <MarkLayer
        drawings={scene.drawings}
        templates={scene.templates}
        doors={scene.doors}
        grid={scene.grid}
        waxFilter={ids.wax}
      />
      {darkness > 0 && lights.length > 0 && (
        <defs>
          <radialGradient id={ids.light}>
            <stop offset="0%" stopColor="black" />
            <stop offset="55%" stopColor="black" />
            <stop offset="100%" stopColor="white" />
          </radialGradient>
          <mask key={lightsKey} id={ids.lit} maskUnits="userSpaceOnUse" x={0} y={0} {...world}>
            <rect {...world} fill="white" />
            {lights.map((light) => (
              <circle
                key={light.id}
                cx={light.x}
                cy={light.y}
                r={light.r}
                fill={`url(#${ids.light})`}
              />
            ))}
          </mask>
        </defs>
      )}
      {darkness > 0 && (
        <rect
          key={lights.length > 0 ? lightsKey : "unlit"}
          {...world}
          fill={lighting.color}
          opacity={darkness}
          mask={lights.length > 0 ? `url(#${ids.lit})` : undefined}
          pointerEvents="none"
        />
      )}
      <FogLayer
        fog={scene.fog}
        audience={audience}
        maskId={ids.fog}
        exploredMaskId={ids.explored}
        grainId={ids.grain}
      />
      {entries.filter((entry) => !entry.entity.visible).map(renderEntry)}
    </>
  );
});

export function SceneCanvas({
  scene,
  audience,
  label,
  plan,
  rulers = false,
  selection = NO_SELECTION,
  objectImages = NO_IMAGES,
  tokenImages = NO_TOKEN_IMAGES,
  glidingTokens = NO_GLIDE,
  tokenImageStatus = NO_IMAGE_STATUS,
  objectImageStatus = NO_IMAGE_STATUS,
  display = FULL_DISPLAY,
  onSelect,
  overlay,
  framing,
  zoom,
  cover = false,
  className,
  ref,
  ...pointer
}: SceneCanvasProps) {
  return (
    <svg
      ref={ref}
      {...pointer}
      className={className}
      style={zoom ? ({ "--stage-zoom": zoom } as CSSProperties) : undefined}
      viewBox={framing ?? viewBox(rulers)}
      preserveAspectRatio={cover ? "xMidYMid slice" : undefined}
      role="group"
      aria-label={label}
    >
      <SceneLayers
        scene={scene}
        audience={audience}
        plan={plan}
        rulers={rulers}
        selection={selection}
        objectImages={objectImages}
        tokenImages={tokenImages}
        glidingTokens={glidingTokens}
        tokenImageStatus={tokenImageStatus}
        objectImageStatus={objectImageStatus}
        display={display}
        onSelect={onSelect}
      />
      {overlay}
    </svg>
  );
}
