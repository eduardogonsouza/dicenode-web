import { useTokenFit } from "@/hooks/tabletop/useTokenFit";
import { memo, type KeyboardEvent, type MouseEvent } from "react";
import type { LiveImageStatus } from "@/types/live";
import type { EntityRef, Framing, Point, TokenEntity } from "@/types/tabletop";
import { DEFAULT_FRAMING } from "@/utils/tabletop/model/schema";
import { canvasFonts, canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import { firstLetter } from "@/utils/format";
import { isDown } from "@/utils/tabletop/model/dying";
import { tokenHeight } from "@/utils/tabletop/model/geometry";
import { ConditionBadges } from "@/components/ConditionBadges";

export type SelectEntity = (ref: EntityRef, additive: boolean) => void;

interface TokenMarkProps {
  token: TokenEntity;
  number: number;
  selected: boolean;
  showHp: boolean;
  circleClip: string;
  auraRadius?: number;
  showConditions?: boolean;
  imageStatus?: LiveImageStatus;
  imageHref?: string | null;
  framing?: Framing;
  glide?: boolean;
  onSelect?: SelectEntity;
}

const MAP_BARS = 2;

interface HpBarProps {
  row?: number;
  current: number;
  max: number;
  half: Point;
  color: string;
}

interface FaceProps {
  token: TokenEntity;
  half: Point;
  circleClip: string;
  imageHref: string | null;
  framing: Framing;
}

export function tokenTransform({ x, y }: Point) {
  return `translate(${x}px, ${y}px)`;
}

function HpBar({ row = 0, current, max, half, color }: HpBarProps) {
  const width = half.x * 1.6;
  const ratio = max > 0 ? Math.min(Math.max(current / max, 0), 1) : 0;
  return (
    <g transform={`translate(${-width / 2} ${half.y + 10 + row * 9})`}>
      <rect width={width} height={7} fill={canvasTheme.track} />
      <rect width={width * ratio} height={7} fill={color} />
    </g>
  );
}

function Ring({ token, half }: Pick<FaceProps, "token" | "half">) {
  const paint = {
    fill: "none",
    stroke: token.color,
    strokeWidth: 4,
    strokeDasharray: token.visible ? undefined : "9 7",
  };
  return token.frame === "square" ? (
    <rect x={-half.x} y={-half.y} width={half.x * 2} height={half.y * 2} {...paint} />
  ) : (
    <ellipse rx={half.x} ry={half.y} {...paint} />
  );
}

function Face({ token, half, circleClip, imageHref, framing }: FaceProps) {
  const auto = useTokenFit(imageHref, token.frame === "circle", half.x / half.y);
  const zoom = auto.zoom * framing.zoom;
  if (!imageHref) {
    return (
      <>
        <ellipse rx={half.x} ry={half.y} fill={canvasTheme.tokenFill} fillOpacity={0.88} />
        <Ring token={{ ...token, frame: "circle" }} half={half} />
        <text
          fill={token.color}
          fontFamily={canvasFonts.type}
          fontWeight={700}
          fontSize={Math.min(half.x, half.y) * 1.05}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {firstLetter(token.name)}
        </text>
      </>
    );
  }
  const flip = `scale(${token.mirrorX ? -1 : 1} ${token.mirrorY ? -1 : 1})`;
  const width = half.x * 2;
  const height = half.y * 2;
  const clipId = `${circleClip}-${token.id}`;
  return (
    <g transform={`rotate(${token.rotation}) ${flip}`}>
      <svg x={-half.x} y={-half.y} width={width} height={height} overflow="hidden">
        {token.frame === "circle" && (
          <clipPath id={clipId}>
            <ellipse cx={half.x} cy={half.y} rx={half.x} ry={half.y} />
          </clipPath>
        )}
        <image
          href={imageHref}
          x={(width * (1 - zoom)) / 2 + (framing.x + auto.x * framing.zoom) * width}
          y={(height * (1 - zoom)) / 2 + (framing.y + auto.y * framing.zoom) * height}
          width={width * zoom}
          height={height * zoom}
          preserveAspectRatio="xMidYMid meet"
          clipPath={token.frame === "circle" ? `url(#${clipId})` : undefined}
        />
      </svg>
      {token.frame !== "none" && <Ring token={token} half={half} />}
    </g>
  );
}

export const TokenMark = memo(function TokenMark({
  token,
  number,
  selected,
  showHp,
  circleClip,
  auraRadius = 0,
  showConditions = true,
  imageStatus,
  imageHref = null,
  framing = DEFAULT_FRAMING,
  glide = false,
  onSelect,
}: TokenMarkProps) {
  const half = { x: token.size / 2, y: tokenHeight(token) / 2 };
  const radius = Math.max(half.x, half.y);
  const interactive = onSelect !== undefined;
  const ref: EntityRef = { kind: "token", id: token.id };
  const selectWithKey = (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect?.(ref, event.shiftKey);
    }
  };
  const legible = { paintOrder: "stroke", stroke: canvasTheme.outline, strokeWidth: 6 } as const;
  const conditions = token.conditions ?? [];
  const down = isDown(token);
  const unavailableY =
    half.y + (token.showLabel ? 64 : showHp && (token.bars ?? token.hp) ? 38 : 28);

  return (
    <g
      className="group/mark data-interactive:cursor-pointer data-interactive:outline-none data-glide:[transition:transform_120ms_linear]"
      data-interactive={interactive || undefined}
      data-glide={glide || undefined}
      data-token-id={token.id}
      style={{ transform: tokenTransform(token) }}
      opacity={token.visible ? token.opacity : 0.8}
      {...(interactive && {
        role: "button",
        tabIndex: 0,
        "aria-pressed": selected,
        "aria-label": [
          `${token.name}, token ${number}`,
          ...(token.visible ? [] : ["oculto"]),
          ...conditions,
        ].join(", "),
        onClick: (event: MouseEvent) => {
          event.stopPropagation();
          onSelect(ref, event.shiftKey);
        },
        onKeyDown: selectWithKey,
      })}
    >
      <g aria-hidden="true">
        {token.aura && auraRadius > 0 && (
          <circle
            r={auraRadius}
            fill={token.aura.color}
            fillOpacity={0.12}
            stroke={token.aura.color}
            strokeOpacity={0.7}
            strokeWidth={3}
            strokeDasharray="14 10"
            pointerEvents="none"
          />
        )}
        {(interactive || selected) && (
          <circle
            className="fill-none stroke-brand [stroke-width:5] opacity-0 data-selected:opacity-100 group-focus-visible/mark:opacity-100"
            data-selected={selected || undefined}
            r={radius + 8}
          />
        )}
        <g
          className="data-down:[filter:grayscale(1)_brightness(0.7)]"
          data-down={down || undefined}
        >
          <Face
            token={token}
            half={half}
            circleClip={circleClip}
            imageHref={imageHref}
            framing={framing}
          />
        </g>
        {imageStatus === "loading" &&
          (token.frame === "square" ? (
            <rect
              data-loading
              className="data-loading:motion-reduce:opacity-75 data-loading:motion-safe:in-data-reduce-motion:opacity-75 data-loading:motion-safe:not-in-data-reduce-motion:animate-stage-image"
              x={-half.x - 6}
              y={-half.y - 6}
              width={(half.x + 6) * 2}
              height={(half.y + 6) * 2}
              fill="none"
              stroke={canvasTheme.chalkDim}
              strokeWidth={3}
              strokeDasharray="10 8"
              pointerEvents="none"
            />
          ) : (
            <ellipse
              data-loading
              className="data-loading:motion-reduce:opacity-75 data-loading:motion-safe:in-data-reduce-motion:opacity-75 data-loading:motion-safe:not-in-data-reduce-motion:animate-stage-image"
              rx={half.x + 6}
              ry={half.y + 6}
              fill="none"
              stroke={canvasTheme.chalkDim}
              strokeWidth={3}
              strokeDasharray="10 8"
              pointerEvents="none"
            />
          ))}
        {imageStatus === "unavailable" && (
          <text
            y={unavailableY}
            fill={canvasTheme.chalkDim}
            fontFamily={canvasFonts.type}
            fontWeight={600}
            fontSize={14}
            textAnchor="middle"
            {...legible}
          >
            Imagem indisponível
          </text>
        )}
        {showConditions && <ConditionBadges conditions={conditions} radius={radius} />}
        {showHp &&
          token.bars
            ?.slice(0, MAP_BARS)
            .map(({ id, current, max }, row) => (
              <HpBar
                key={id}
                row={row}
                current={current}
                max={max}
                half={half}
                color={token.color}
              />
            ))}
        {showHp && token.hp && !token.bars && (
          <HpBar current={token.hp.current} max={token.hp.max} half={half} color={token.color} />
        )}
        {token.showLabel && (
          <text
            y={half.y + 42}
            fill={canvasTheme.chalkDim}
            fontFamily={canvasFonts.type}
            fontWeight={700}
            fontSize={20}
            textAnchor="middle"
            {...legible}
          >
            {token.visible ? token.name : `${token.name} · oculto`}
          </text>
        )}
      </g>
    </g>
  );
});
