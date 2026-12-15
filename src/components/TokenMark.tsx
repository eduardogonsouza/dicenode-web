import { memo, type KeyboardEvent, type MouseEvent } from "react";
import type { LiveImageStatus } from "@/types/live";
import type { EntityRef, Point, TokenEntity } from "@/types/tabletop";
import { canvasFonts, canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import { initials } from "@/utils/format";
import { isDown } from "@/utils/tabletop/model/dying";
import { tokenHeight } from "@/utils/tabletop/model/geometry";
import { ConditionBadges } from "./ConditionBadges";
import styles from "@/styles/tabletop.module.scss";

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
  onSelect?: SelectEntity;
}

interface HpBarProps {
  current: number;
  max: number;
  half: Point;
  color: string;
}

interface FaceProps {
  token: TokenEntity;
  half: Point;
  circleClip: string;
}

export function tokenTransform({ x, y }: Point) {
  return `translate(${x}px, ${y}px)`;
}

function HpBar({ current, max, half, color }: HpBarProps) {
  const width = half.x * 1.6;
  const ratio = max > 0 ? Math.min(Math.max(current / max, 0), 1) : 0;
  return (
    <g transform={`translate(${-width / 2} ${half.y + 10})`}>
      <rect width={width} height={7} fill={canvasTheme.track} />
      <rect width={width * ratio} height={7} fill={color} />
    </g>
  );
}

function Ring({ token, half }: Omit<FaceProps, "circleClip">) {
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

function Face({ token, half, circleClip }: FaceProps) {
  if (!token.imageDataUrl) {
    return (
      <>
        <ellipse rx={half.x} ry={half.y} fill={canvasTheme.tokenFill} fillOpacity={0.88} />
        <Ring token={{ ...token, frame: "circle" }} half={half} />
        <text
          fill={token.color}
          fontFamily={canvasFonts.type}
          fontWeight={700}
          fontSize={Math.min(half.x, half.y) * 0.66}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {initials(token.name)}
        </text>
      </>
    );
  }
  const flip = `scale(${token.mirrorX ? -1 : 1} ${token.mirrorY ? -1 : 1})`;
  return (
    <g transform={`rotate(${token.rotation}) ${flip}`}>
      <image
        href={token.imageDataUrl}
        x={-half.x}
        y={-half.y}
        width={half.x * 2}
        height={half.y * 2}
        preserveAspectRatio="xMidYMid slice"
        clipPath={token.frame === "circle" ? `url(#${circleClip})` : undefined}
      />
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
  const unavailableY = half.y + (token.showLabel ? 64 : showHp && token.hp ? 38 : 28);

  return (
    <g
      className={interactive ? styles.stageToken : undefined}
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
        {interactive && <circle className={styles.stageFocusRing} r={radius + 12} />}
        {selected && <circle className={styles.stageSelection} r={radius + 14} />}
        <g className={down ? styles.stageTokenDown : undefined}>
          <Face token={token} half={half} circleClip={circleClip} />
        </g>
        {imageStatus === "loading" &&
          (token.frame === "square" ? (
            <rect
              className={styles.stageImageLoading}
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
              className={styles.stageImageLoading}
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
        {showHp && token.hp && (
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
