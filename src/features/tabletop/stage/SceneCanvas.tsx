import { memo, useId, type ReactNode, type Ref } from "react";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/features/tabletop/model/limits";
import type { Audience } from "@/types/editor";
import type { TabletopScene } from "@/types/tabletop";
import { canvasTheme } from "./canvasTheme";
import { FogLayer } from "./FogLayer";
import { MarkLayer } from "./MarkLayer";
import { Rulers } from "./Rulers";
import { TokenMark } from "./TokenMark";
import { OFF_WORLD_REACH, RULER_SIZE } from "./viewport";

interface SceneLayersProps {
  scene: TabletopScene;
  audience: Audience;
  plan?: ReactNode;
  rulers: boolean;
  selectedTokenId: string | null;
  onSelectToken?: (tokenId: string | null) => void;
}

interface SceneCanvasProps extends Partial<SceneLayersProps> {
  scene: TabletopScene;
  audience: Audience;
  label: string;
  overlay?: ReactNode;
  framing?: string;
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

function viewBox(rulers: boolean) {
  const margin = rulers ? RULER_SIZE : 0;
  return `${-margin} ${-margin} ${WORLD_WIDTH + margin} ${WORLD_HEIGHT + margin}`;
}

const SceneLayers = memo(function SceneLayers({
  scene,
  audience,
  plan,
  rulers,
  selectedTokenId,
  onSelectToken,
}: SceneLayersProps) {
  const prefix = useId().replace(/[^a-zA-Z0-9-]/g, "");
  const ids = {
    glow: `${prefix}-glow`,
    grid: `${prefix}-grid`,
    wax: `${prefix}-wax`,
    grain: `${prefix}-grain`,
    fog: `${prefix}-fog`,
  };
  const forPlayers = audience === "players";
  const tokens = scene.tokens
    .map((token, index) => ({ token, number: index + 1 }))
    .filter(({ token }) => !forPlayers || token.visible);
  const groundTokens = tokens.filter(({ token }) => token.visible);
  const hiddenTokens = tokens.filter(({ token }) => !token.visible);
  const renderToken = ({ token, number }: (typeof tokens)[number]) => (
    <TokenMark
      key={token.id}
      token={token}
      number={number}
      selected={token.id === selectedTokenId}
      showHp={!forPlayers || token.hpHiddenFromPlayers !== true}
      onSelect={onSelectToken}
    />
  );
  const world = { width: WORLD_WIDTH, height: WORLD_HEIGHT };
  const cell = scene.grid.size;

  return (
    <>
      <defs>
        <radialGradient id={ids.glow} cx="50%" cy="40%" r="75%">
          <stop offset="0%" stopColor={canvasTheme.boardGlow} />
          <stop offset="60%" stopColor={scene.background.color} />
          <stop offset="100%" stopColor={canvasTheme.rulerBand} />
        </radialGradient>
        <pattern id={ids.grid} width={cell} height={cell} patternUnits="userSpaceOnUse">
          <path
            d={`M${cell} 0H0V${cell}`}
            fill="none"
            stroke={scene.grid.color}
            strokeWidth={1.5}
          />
        </pattern>
        <filter id={ids.wax}>
          <feTurbulence type="fractalNoise" baseFrequency="0.45" numOctaves={2} result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale={7} />
        </filter>
        <filter id={ids.grain} x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.7"
            numOctaves={2}
            stitchTiles="stitch"
          />
          <feColorMatrix values="0 0 0 0 0.75  0 0 0 0 0.74  0 0 0 0 0.68  0 0 0 0.1 0" />
        </filter>
      </defs>

      {rulers && (
        <>
          <OffWorld gridId={ids.grid} gridOpacity={scene.grid.visible ? scene.grid.opacity : 0} />
          <Rulers cellSize={cell} />
        </>
      )}
      <rect {...world} fill={`url(#${ids.glow})`} />
      {plan}
      {scene.grid.visible && (
        <rect {...world} fill={`url(#${ids.grid})`} opacity={scene.grid.opacity} />
      )}
      {groundTokens.map(renderToken)}
      <MarkLayer
        drawings={scene.drawings}
        templates={scene.templates}
        doors={scene.doors}
        waxFilter={ids.wax}
      />
      <FogLayer fog={scene.fog} audience={audience} maskId={ids.fog} grainId={ids.grain} />
      {hiddenTokens.map(renderToken)}
    </>
  );
});

export function SceneCanvas({
  scene,
  audience,
  label,
  plan,
  rulers = false,
  selectedTokenId = null,
  onSelectToken,
  overlay,
  framing,
  cover = false,
  className,
  ref,
}: SceneCanvasProps) {
  return (
    <svg
      ref={ref}
      className={className}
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
        selectedTokenId={selectedTokenId}
        onSelectToken={onSelectToken}
      />
      {overlay}
    </svg>
  );
}
